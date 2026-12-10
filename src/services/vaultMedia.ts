import {Directory,File,FileMode,Paths} from 'expo-file-system';
import {randomUUID} from 'expo-crypto';
import type {Attachment,Note} from '@/domains/notes';
import {MEDIA_CHUNK,MEDIA_OVERHEAD,MAX_MEDIA_COUNT,MAX_MEDIA_SIZE,MAX_MEDIA_TOTAL,mediaAAD,mediaCipherSize,decodeVaultContent,encodeVaultContent,isMediaSealed,unwrapMediaSealed,vaultMediaRefSchema,type VaultMediaRef} from '@/domains/vaultMedia';
import {actualFileSize} from './media';
import type {openVault} from './vault';
type Session=Awaited<ReturnType<typeof openVault>>;
export type RevealedMedia={attachments:Attachment[];refs:VaultMediaRef[];dispose:()=>void};
const originals=new Directory(Paths.document,'attachments');
const encrypted=new Directory(Paths.document,'vault-media');
const revealed=new Directory(Paths.cache,'vault-revealed');
const cleanup=new Directory(Paths.document,'vault-cleanup');
const ownedPath=/^attachments\/[a-zA-Z0-9-]{1,80}\.[a-zA-Z0-9]{1,10}$/;
const safeDelete=(f:File|Directory)=>{if(f.exists)f.delete();};
function encryptedFile(ref:VaultMediaRef){return new File(encrypted,ref.fileId+'.sealed');}
function sourceFile(item:Attachment){if(!ownedPath.test(item.uri))throw Error('Attachment is not in TNDev-owned storage');return new File(originals,item.uri.slice('attachments/'.length));}
function checkSize(size:number,kind:string){if(!Number.isSafeInteger(size)||size<=0)throw Error('The '+kind+' attachment is empty or missing. Remove it and import it again. Your note was not changed.');if(size>MAX_MEDIA_SIZE)throw Error('The '+kind+' attachment is '+(size/1048576).toFixed(1)+' MB; the limit is 100 MB per file.');}
async function encryptFile(session:Session,noteId:string,item:Attachment):Promise<VaultMediaRef>{
 const source=sourceFile(item),size=actualFileSize(source);checkSize(size,item.kind);
 const ref=vaultMediaRefSchema.parse({id:item.id,kind:item.kind,fileId:randomUUID(),extension:source.extension,size,duration:item.duration,name:item.name,mimeType:item.mimeType,waveform:item.waveform});
 encrypted.create({idempotent:true,intermediates:true});
 const dest=encryptedFile(ref);dest.create();
 let input:ReturnType<File['open']>|undefined,output:ReturnType<File['open']>|undefined,ok=false;
 try{
  input=source.open(FileMode.ReadOnly);output=dest.open(FileMode.WriteOnly);
  for(let offset=0,index=0;offset<ref.size;index++){
   const n=Math.min(MEDIA_CHUNK,ref.size-offset),bytes=input.readBytes(n);
   if(bytes.length!==n)throw Error('Attachment changed during encryption');
   const sealed=await session.encryptBytes(bytes,mediaAAD(noteId,ref,index));
   if(sealed.length!==n+MEDIA_OVERHEAD)throw Error('Unexpected encrypted media frame size');
   output.writeBytes(sealed);offset+=n;
  }
  if(actualFileSize(source)!==ref.size)throw Error('Attachment changed during encryption');
  output.close();output=undefined;
  if(actualFileSize(dest)!==mediaCipherSize(ref.size))throw Error('Encrypted attachment write incomplete');
  // Verify the bytes persisted on disk before allowing deletion of originals.
  input.offset=0;
  const verify=dest.open(FileMode.ReadOnly);
  try{for(let offset=0,index=0;offset<ref.size;index++){
   const n=Math.min(MEDIA_CHUNK,ref.size-offset),original=input.readBytes(n),encoded=verify.readBytes(n+MEDIA_OVERHEAD);
   if(original.length!==n||encoded.length!==n+MEDIA_OVERHEAD)throw Error('Protected media readback incomplete');
   const plain=await session.decryptBytes(encoded,mediaAAD(noteId,ref,index));
   if(plain.length!==n||!plain.every((v,i)=>v===original[i]))throw Error('Protected media readback verification failed');
   offset+=n;
  }}finally{verify.close();}
  ok=true;return ref;
 }finally{try{input?.close();}finally{try{output?.close();}finally{if(!ok)safeDelete(dest);}}}
}
async function decryptFile(session:Session,noteId:string,ref:VaultMediaRef,dir:Directory,isCurrent:()=>boolean):Promise<Attachment>{
 const source=encryptedFile(ref);
 if(!source.exists||actualFileSize(source)!==mediaCipherSize(ref.size))throw Error('Protected attachment is missing or incomplete');
 const dest=new File(dir,ref.id+ref.extension);dest.create();
 let input:ReturnType<File['open']>|undefined,output:ReturnType<File['open']>|undefined,ok=false;
 try{
  input=source.open(FileMode.ReadOnly);output=dest.open(FileMode.WriteOnly);
  for(let offset=0,index=0;offset<ref.size;index++){
   if(!isCurrent())throw Error('Protected media reveal cancelled');
   const n=Math.min(MEDIA_CHUNK,ref.size-offset),bytes=input.readBytes(n+MEDIA_OVERHEAD);
   if(bytes.length!==n+MEDIA_OVERHEAD)throw Error('Invalid encrypted attachment frame');
   const plain=await session.decryptBytes(bytes,mediaAAD(noteId,ref,index));
   if(!isCurrent()||plain.length!==n)throw Error('Protected attachment reveal interrupted');
   output.writeBytes(plain);offset+=n;
  }
  output.close();output=undefined;
  if(actualFileSize(dest)!==ref.size)throw Error('Protected attachment restore incomplete');
  ok=true;return {id:ref.id,kind:ref.kind,uri:dest.uri,duration:ref.duration,name:ref.name,mimeType:ref.mimeType,size:ref.size,waveform:ref.waveform};
 }finally{try{input?.close();}finally{try{output?.close();}finally{if(!ok)safeDelete(dest);}}}
}
export async function sealNoteContent(session:Session,note:Note,existing:VaultMediaRef[]=[]){
 if(note.attachments.length>MAX_MEDIA_COUNT)throw Error('Protected notes support up to 24 attachments');
 let total=0;for(const a of note.attachments){const prior=existing.find(r=>r.id===a.id);const size=prior?.size??actualFileSize(sourceFile(a));checkSize(size,a.kind);total+=size;}
 if(total>MAX_MEDIA_TOTAL)throw Error('Protected attachments exceed 250 MB total');
 const refs:VaultMediaRef[]=[],sourceUris:string[]=[];
 for(const a of note.attachments){
  const prior=existing.find(r=>r.id===a.id);
  if(prior){refs.push(prior);continue;}
  refs.push(await encryptFile(session,note.id,a));sourceUris.push(a.uri);
 }
 const wrapped=refs.length>0||!!note.title;
 const ciphertext=await session.encrypt(wrapped?encodeVaultContent(note.text,refs,note.title):note.text,note.id);
 if(wrapped&&!ciphertext.startsWith('v2:'))throw Error('Media requires the current device vault key');
 const sealed=wrapped?'v3:'+ciphertext.slice(3):ciphertext;
 return {sealed,sourceUris,refs};
}
export async function openNoteContent(session:Session,sealed:string,noteId:string,isCurrent:()=>boolean){
 const text=await session.decrypt(unwrapMediaSealed(sealed),noteId);
 if(!isMediaSealed(sealed))return {text,title:undefined,media:{attachments:[],refs:[],dispose:()=>{}} as RevealedMedia};
 const content=decodeVaultContent(text);
 const dir=new Directory(revealed,randomUUID());
 dir.create({idempotent:true,intermediates:true});
 try{
  const attachments:Attachment[]=[];
  for(const ref of content.media){if(!isCurrent())throw Error('Protected media reveal cancelled');attachments.push(await decryptFile(session,noteId,ref,dir,isCurrent));}
  if(!isCurrent())throw Error('Protected media reveal cancelled');
  return {text:content.text,title:content.title,media:{attachments,refs:content.media,dispose:()=>safeDelete(dir)}};
 }catch(e){safeDelete(dir);throw e;}
}
// Write intent BEFORE committing the protected note. Originals remain until the
// note transaction succeeds; a crash leaves a retryable cleanup record.
export function journalVaultCleanup(noteId:string,sourceUris:string[],expectedSealed?:string){
 if(!sourceUris.length)return;
 if(sourceUris.some(uri=>!ownedPath.test(uri)))throw Error('Invalid protected attachment cleanup path');
 cleanup.create({idempotent:true,intermediates:true});
 const file=new File(cleanup,randomUUID()+'.json');file.create();file.write(JSON.stringify({noteId,sourceUris,expectedSealed}));
}
export async function finishVaultCleanup(notes:Note[]){
 let entries:(File|Directory)[];
 try{if(!cleanup.exists)return true;entries=cleanup.list();}catch{return false;}
 let ok=true;
 for(const entry of entries){
  if(!(entry instanceof File)||!entry.name.endsWith('.json'))continue;
  try{
   const record=JSON.parse(await entry.text()) as {noteId:string;sourceUris:string[];expectedSealed?:string};
   if(!Array.isArray(record.sourceUris)||record.sourceUris.some(uri=>typeof uri!=='string'||!ownedPath.test(uri)))throw Error('Invalid cleanup journal');
   if(!notes.some(n=>n.id===record.noteId&&n.sealed&&(!record.expectedSealed||n.sealed===record.expectedSealed)))continue;
   for(const uri of record.sourceUris){if(notes.some(n=>n.attachments.some(a=>a.uri===uri)))continue;safeDelete(new File(originals,uri.slice('attachments/'.length)));}
   safeDelete(entry);
  }catch{ok=false;}
 }
 return ok;
}
export function purgeRevealedMedia(){safeDelete(revealed);}
