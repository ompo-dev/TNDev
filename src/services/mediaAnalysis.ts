import {requireOptionalNativeModule} from 'expo-modules-core';
import {resolveMediaUri} from './media';
import type {Attachment} from '@/domains/notes';
type MediaModule={waveformAsync(uri:string,bins:number):Promise<number[]>;imageColorsAsync(uri:string,columns:number,rows:number):Promise<string[]>};
const native=requireOptionalNativeModule<MediaModule>('TNDevMedia');
export async function audioPeaks(item:Attachment,bins=68):Promise<number[]>{
 if(!native||item.kind!=='audio')return [];
 try{const values=await native.waveformAsync(resolveMediaUri(item.uri),bins);return Array.isArray(values)&&values.length===bins&&values.every(v=>Number.isFinite(v)&&v>=0&&v<=1)?values:[];}catch{return [];}
}
export async function imageColors(item:Attachment,columns=24,rows=17):Promise<string[]>{
 if(!native||item.kind!=='image')return [];
 try{const colors=await native.imageColorsAsync(resolveMediaUri(item.uri),columns,rows);return Array.isArray(colors)&&colors.length===columns*rows&&colors.every(c=>/^#[0-9a-f]{6}$/i.test(c))?colors:[];}catch{return [];}
}
