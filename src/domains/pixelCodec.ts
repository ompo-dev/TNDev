import {decode as jpegDecode} from 'jpeg-js';
import {decode as pngDecode,encode as pngEncode,hasPngSignature,convertIndexedToRgb} from 'fast-png';
import type {PixelGrid} from './pixelBrush.ts';
export function decodePixelGrid(bytes:Uint8Array):PixelGrid{
 let w:number,h:number,channels:number,data:Uint8Array|Uint16Array|Uint8ClampedArray,depth:number;
 if(hasPngSignature(bytes)){const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);if(header.getUint32(16)*header.getUint32(20)>16000000)throw Error('Image exceeds decoding limit');const p=pngDecode(bytes);w=p.width;h=p.height;data=p.palette?convertIndexedToRgb(p):p.data;channels=p.palette?data.length/(w*h):p.channels;depth=p.palette?8:p.depth;if(depth<8)throw Error('Unsupported low-bit-depth grayscale image');}
 else if(bytes[0]===255&&bytes[1]===216){const p=jpegDecode(bytes,{useTArray:true,formatAsRGBA:true,maxResolutionInMP:16,maxMemoryUsageInMB:128});w=p.width;h=p.height;channels=4;data=p.data;depth=8;}else throw Error('Unsupported image format');
 const width=Math.max(1,Math.min(512,Math.floor(w))),height=Math.max(1,Math.round(width/1.45));const output=new Uint8Array(width*height*4);
 const cw=Math.min(w,h*1.45),ch=Math.min(h,w/1.45),ox=(w-cw)/2,oy=(h-ch)/2,scale=depth===16?257:1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const s=(Math.min(h-1,Math.floor(oy+y*ch/height))*w+Math.min(w-1,Math.floor(ox+x*cw/width)))*channels,d=(y*width+x)*4;const g=data[s]/scale;output[d]=g;output[d+1]=channels<=2?g:data[s+1]/scale;output[d+2]=channels<=2?g:data[s+2]/scale;output[d+3]=channels===2?data[s+1]/scale:channels===4?data[s+3]/scale:255;}
 return {width,height,data:output};
}
export function gridUri(grid:PixelGrid){const bytes=pngEncode({...grid,channels:4,depth:8},{zlib:{level:1}});let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));return 'data:image/png;base64,'+btoa(str);}
