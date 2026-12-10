import * as Picker from 'expo-image-picker';
import * as Documents from 'expo-document-picker';
import {File,Directory,Paths,FileMode} from 'expo-file-system';
import {randomUUID} from 'expo-crypto';
import {verifiedMediaCopy} from '@/domains/mediaCopy';
import type {Attachment} from '@/domains/notes';
import {Platform,Share} from 'react-native';
export function resolveMediaUri(uri:string){return uri.startsWith('attachments/')?new File(Paths.document,uri).uri:uri;}
export async function discardImportedMedia(items:Attachment[]){for(const a of items){if(/^attachments\/[a-zA-Z0-9-]{1,80}\.[a-zA-Z0-9]{1,10}$/.test(a.uri)){try{const f=new File(Paths.document,a.uri);if(f.exists)f.delete();}catch{}}}}
export async function discardRecordedMedia(uri:string){try{const file=new File(uri);if(file.exists&&uri.startsWith(Paths.cache.uri))file.delete();}catch{/* The OS owns the recording cache. */}}
export function actualFileSize(file:File){if(!file.exists)return 0;const h=file.open(FileMode.ReadOnly);try{return h.size??file.size??0;}finally{h.close();}}
export async function persistMedia(uri:string,kind:Attachment['kind'],duration?:number,metadata?:{name?:string;mimeType?:string}):Promise<Attachment>{const id=randomUUID();const dir=new Directory(Paths.document,'attachments');dir.create({idempotent:true,intermediates:true});const source=new File(uri);const extension=/^\.[a-zA-Z0-9]{1,10}$/.test(source.extension)?source.extension:({image:'.jpg',video:'.mp4',audio:'.m4a',document:'.bin'}[kind]);const dest=new File(dir,id+extension);const size=actualFileSize(source);if(!Number.isSafeInteger(size)||size<=0)throw Error('The selected '+kind+' file is empty or unavailable. Please import it again.');await verifiedMediaCopy(size,async()=>{await source.copy(dest);},()=>actualFileSize(new File(dest.uri)),()=>{const partial=new File(dest.uri);if(partial.exists)partial.delete();});return {id,kind,uri:'attachments/'+id+extension,duration,name:metadata?.name?.slice(0,255),mimeType:metadata?.mimeType?.slice(0,160),size};}
async function importBatch<T>(assets:T[],persist:(asset:T)=>Promise<Attachment>){const imported:Attachment[]=[];try{for(const asset of assets)imported.push(await persist(asset));return imported;}catch(e){await discardImportedMedia(imported);throw e;}}
export async function pickMedia(camera=false,kind:'image'|'video'|'both'='both'):Promise<Attachment[]>{
 if(camera){const p=await Picker.requestCameraPermissionsAsync();if(!p.granted)throw Error('Camera permission denied');}
 const options:Picker.ImagePickerOptions={mediaTypes:kind==='both'?['images','videos']:kind==='image'?['images']:['videos'],allowsMultipleSelection:!camera,quality:0.9};
 const r=camera?await Picker.launchCameraAsync(options):await Picker.launchImageLibraryAsync(options);
 if(r.canceled)return [];
 return importBatch(r.assets,a=>persistMedia(a.uri,a.type==='video'||kind==='video'?'video':'image',a.duration??undefined,{name:a.fileName??undefined,mimeType:a.mimeType}));
}
export async function pickAudio():Promise<Attachment[]>{const r=await Documents.getDocumentAsync({type:'audio/*',copyToCacheDirectory:true,multiple:true});return r.canceled?[]:importBatch(r.assets,a=>persistMedia(a.uri,'audio',undefined,{name:a.name,mimeType:a.mimeType}));}
export async function pickDocuments():Promise<Attachment[]>{const r=await Documents.getDocumentAsync({type:'*/*',copyToCacheDirectory:true,multiple:true});return r.canceled?[]:importBatch(r.assets,a=>persistMedia(a.uri,'document',undefined,{name:a.name,mimeType:a.mimeType}));}
export async function exportDocument(item:Attachment){
 if(item.kind!=='document')throw Error('Not a document');
 const source=new File(resolveMediaUri(item.uri));if(!source.exists)throw Error('File unavailable');
 if(Platform.OS==='ios'){await Share.share({url:source.uri});return;}
 const destination=await Directory.pickDirectoryAsync();
 const name=(item.name||source.name).replace(/[\\/:*?"<>|]/g,'_').replace(/^\.+/,'_').slice(0,255)||source.name;
 const target=new File(destination,name);
 if(target.exists)throw Error('A file with this name already exists');
 await source.copy(target);
}
