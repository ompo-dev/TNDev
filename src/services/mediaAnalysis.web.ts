import type {Attachment} from '@/domains/notes';
import {resolveMediaUri} from './media';
export async function audioPeaks(item:Attachment,bins=68):Promise<number[]>{
 if(item.kind!=='audio')return [];
 let ctx:AudioContext|undefined;
 try{ctx=new AudioContext();const bytes=await (await fetch(resolveMediaUri(item.uri))).arrayBuffer();const audio=await ctx.decodeAudioData(bytes);const peaks=Array(bins).fill(0) as number[];
  for(let c=0;c<audio.numberOfChannels;c++){const samples=audio.getChannelData(c);for(let i=0;i<samples.length;i++){const bin=Math.min(bins-1,Math.floor(i*bins/samples.length));peaks[bin]=Math.max(peaks[bin],Math.min(1,Math.abs(samples[i])));}}
  return peaks;
 }catch{return [];}finally{await ctx?.close().catch(()=>{});}
}
export async function imageColors(item:Attachment,columns=24,rows=17):Promise<string[]>{
 if(item.kind!=='image')return [];
 try{const image=new Image();image.src=resolveMediaUri(item.uri);await image.decode();const canvas=document.createElement('canvas');canvas.width=columns;canvas.height=rows;const ctx=canvas.getContext('2d');if(!ctx)return [];
 const w=Math.min(image.naturalWidth,image.naturalHeight*1.45),h=Math.min(image.naturalHeight,image.naturalWidth/1.45);
 ctx.drawImage(image,(image.naturalWidth-w)/2,(image.naturalHeight-h)/2,w,h,0,0,columns,rows);
 const bytes=ctx.getImageData(0,0,columns,rows).data;return Array.from({length:columns*rows},(_,i)=>'#'+Array.from(bytes.slice(i*4,i*4+3),n=>n.toString(16).padStart(2,'0')).join(''));
 }catch{return [];}
}
