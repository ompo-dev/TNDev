import * as Picker from 'expo-image-picker';
import {randomUUID} from 'expo-crypto';
import type {Attachment} from '@/domains/notes';
export const resolveMediaUri=(uri:string)=>uri;
export async function persistMedia(uri:string,kind:Attachment['kind'],duration?:number):Promise<Attachment>{const blob=await (await fetch(uri)).blob();if(blob.size>2_000_000)throw Error('Web attachment limit is 2 MB in this version');const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onerror=()=>reject(r.error);r.onload=()=>resolve(String(r.result));r.readAsDataURL(blob);});return {id:randomUUID(),kind,uri:data,duration};}
export async function pickMedia(camera=false):Promise<Attachment[]>{const r=await Picker.launchImageLibraryAsync({mediaTypes:['images','videos'],allowsMultipleSelection:!camera});return r.canceled?[]:Promise.all(r.assets.map(a=>persistMedia(a.uri,a.type==='video'?'video':'image',a.duration??undefined)));}
