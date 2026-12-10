import * as Picker from 'expo-image-picker';
import * as Documents from 'expo-document-picker';
import {randomUUID} from 'expo-crypto';
import type {Attachment} from '@/domains/notes';
export const resolveMediaUri=(uri:string)=>uri;
export async function discardImportedMedia(_items:Attachment[]){}
export async function discardRecordedMedia(_uri:string){}
export async function persistMedia(uri:string,kind:Attachment['kind'],duration?:number,metadata?:{name?:string;mimeType?:string}):Promise<Attachment>{const blob=await (await fetch(uri)).blob();if(blob.size>2_000_000)throw Error('Web attachment limit is 2 MB in this version');const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onerror=()=>reject(r.error);r.onload=()=>resolve(String(r.result));r.readAsDataURL(blob);});return {id:randomUUID(),kind,uri:data,duration,name:metadata?.name?.slice(0,255),mimeType:(metadata?.mimeType||blob.type)?.slice(0,160),size:blob.size};}
export async function pickMedia(camera=false,kind:'image'|'video'|'both'='both'):Promise<Attachment[]>{
 const options:Picker.ImagePickerOptions={mediaTypes:kind==='both'?['images','videos']:kind==='image'?['images']:['videos'],allowsMultipleSelection:!camera,base64:false};
 const r=camera?await Picker.launchCameraAsync(options):await Picker.launchImageLibraryAsync(options);
 return r.canceled?[]:Promise.all(r.assets.map(a=>persistMedia(a.uri,a.type==='video'||kind==='video'?'video':'image',a.duration??undefined)));
}
export async function pickAudio():Promise<Attachment[]>{const r=await Documents.getDocumentAsync({type:'audio/*',multiple:true,copyToCacheDirectory:true,base64:false});return r.canceled?[]:Promise.all(r.assets.map(a=>persistMedia(a.uri,'audio',undefined,{name:a.name,mimeType:a.mimeType})));}
export async function pickDocuments():Promise<Attachment[]>{const r=await Documents.getDocumentAsync({type:'*/*',copyToCacheDirectory:true,multiple:true,base64:false});return r.canceled?[]:Promise.all(r.assets.map(a=>persistMedia(a.uri,'document',undefined,{name:a.name,mimeType:a.mimeType})));}
export async function exportDocument(item:Attachment){
 if(item.kind!=='document'||!item.uri.startsWith('data:'))throw Error('File unavailable');
 const blob=await (await fetch(item.uri)).blob();const url=URL.createObjectURL(blob);
 try{const a=document.createElement('a');a.href=url;a.download=item.name||'document';document.body.append(a);a.click();a.remove();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}
}
