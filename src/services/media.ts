import * as Picker from 'expo-image-picker';
import * as Documents from 'expo-document-picker';
import {File,Directory,Paths} from 'expo-file-system';
import {randomUUID} from 'expo-crypto';
import type {Attachment} from '@/domains/notes';
export function resolveMediaUri(uri:string){return uri.startsWith('attachments/')?new File(Paths.document,uri).uri:uri;}
export async function discardRecordedMedia(uri:string){try{const file=new File(uri);if(file.exists&&uri.startsWith(Paths.cache.uri))file.delete();}catch{/* The OS owns the recording cache. */}}
export async function persistMedia(uri:string,kind:Attachment['kind'],duration?:number):Promise<Attachment>{const id=randomUUID();const dir=new Directory(Paths.document,'attachments');dir.create({idempotent:true,intermediates:true});const source=new File(uri);const extension=source.extension||({image:'.jpg',video:'.mp4',audio:'.m4a'}[kind]);const dest=new File(dir,id+extension);source.copy(dest);return {id,kind,uri:'attachments/'+id+extension,duration};}
export async function pickMedia(camera=false,kind:'image'|'video'|'both'='both'):Promise<Attachment[]>{
 if(camera){const p=await Picker.requestCameraPermissionsAsync();if(!p.granted)throw Error('Camera permission denied');}
 const options:Picker.ImagePickerOptions={mediaTypes:kind==='both'?['images','videos']:kind==='image'?['images']:['videos'],allowsMultipleSelection:!camera,quality:0.9};
 const r=camera?await Picker.launchCameraAsync(options):await Picker.launchImageLibraryAsync(options);
 if(r.canceled)return [];
 return Promise.all(r.assets.map(a=>persistMedia(a.uri,a.type==='video'||kind==='video'?'video':'image',a.duration??undefined)));
}
export async function pickAudio():Promise<Attachment[]>{const r=await Documents.getDocumentAsync({type:'audio/*',copyToCacheDirectory:true,multiple:true});return r.canceled?[]:Promise.all(r.assets.map(a=>persistMedia(a.uri,'audio')));}
