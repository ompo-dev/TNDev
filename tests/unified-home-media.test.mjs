import test from 'node:test';
import assert from 'node:assert/strict';
import {swapPixels,markNoiseRange,binPeaks,meterPeak} from '../src/domains/pixelBrush.ts';
import {wavPeaks} from '../src/domains/wavPeaks.ts';
import {noiseWav} from '../src/domains/mediaMask.ts';
import {folderSchema,assertNote,newNote} from '../src/domains/notes.ts';
import {encodeVaultContent,decodeVaultContent} from '../src/domains/vaultMedia.ts';
import {dateISO,addDays} from '../src/core/date.ts';
import {decodePixelGrid,gridUri} from '../src/domains/pixelCodec.ts';
import {encode as pngEncode,decode as pngDecode} from 'fast-png';
import jpeg from 'jpeg-js';
test('brush swaps complete RGBA pixels exclusively within the touched region',()=>{
 const data=Uint8Array.from({length:12*12*4},(_,i)=>i%251),original=new Uint8Array(data),g={width:12,height:12,data};
 swapPixels(g,6,6,3,()=>.13);
 const pixels=d=>Array.from({length:d.length/4},(_,i)=>Array.from(d.slice(i*4,i*4+4)).join(',')).sort();
 assert.deepEqual(pixels(data),pixels(original));assert.notDeepEqual(data,original);
 for(let y=0;y<12;y++)for(let x=0;x<12;x++)if((x-6)**2+(y-6)**2>9)assert.deepEqual(data.slice((y*12+x)*4,(y*12+x)*4+4),original.slice((y*12+x)*4,(y*12+x)*4+4));
});
test('audio brush covers swept interval only; actual waveform bins reflect amplitude',()=>{
 const m=Array(68).fill(false);markNoiseRange(m,10,20,2);assert.equal(m.filter(Boolean).length,15);assert.equal(m[7],false);assert.equal(m[22],true);assert.equal(m[23],false);
 assert.equal(meterPeak(0),1);assert.equal(meterPeak(-20),.1);
 assert.deepEqual(binPeaks([.2,.5,.1,.9],2),[.5,.9]);
 const bytes=noiseWav(1,8000);const v=new DataView(bytes.buffer);for(let i=44;i<bytes.length;i+=2)v.setInt16(i,i<8044?1000:16000,true);
 const p=wavPeaks(bytes,68);assert.equal(p.length,68);assert.ok(p[0]<p[67]);assert.deepEqual(wavPeaks(new Uint8Array(4)),[]);
});
test('folder appearance migrates old folders, rejects invalid colors and persists selection',()=>{
 const old={id:'folder',name:'Ideas',parentId:null,bookmarked:false,vault:false};assert.equal(folderSchema.parse(old).icon,undefined);assert.equal(folderSchema.parse({...old,icon:'heart',color:'#008df5'}).color,'#008df5');assert.throws(()=>folderSchema.parse({...old,color:'red'}));
 assert.equal(dateISO(new Date(2026,11,10,23)), '2026-12-10');assert.equal(addDays('2026-12-31',1),'2027-01-01');
});
test('recorded waveform stays inside protected media manifest',()=>{
 const wave=Array(68).fill(.2),a={id:'audio',kind:'audio',uri:'attachments/audio.m4a',waveform:wave};
 assert.equal(assertNote({...newNote('n'),attachments:[a]}).attachments[0].waveform.length,68);
 assert.throws(()=>assertNote({...newNote('n'),sealed:'v3:fake',attachments:[a]}));
 const r={id:'audio',kind:'audio',fileId:'file',extension:'.m4a',size:12,waveform:wave};
 assert.deepEqual(decodeVaultContent(encodeVaultContent('x',[r])).media[0].waveform,wave);
});
test('real PNG and JPEG decode into a bounded preview; PNG output keeps exact shuffled pixels',()=>{
 const width=29,height=20,data=Uint8Array.from({length:width*height*4},(_,i)=>i%4===3?255:i%251);
 const png=pngEncode({width,height,data,depth:8,channels:4});
 const grid=decodePixelGrid(png);assert.equal(grid.width,29);assert.equal(grid.height,20);assert.equal(grid.data.length,29*20*4);
 swapPixels(grid,14,10,5,()=>.42);
 const uri=gridUri(grid);const decoded=pngDecode(Buffer.from(uri.split(',')[1],'base64'));assert.deepEqual(decoded.data,grid.data);
 const jpg=jpeg.encode({width,height,data},85).data;
 const photo=decodePixelGrid(jpg);assert.equal(photo.width,29);assert.equal(photo.height,20);assert.ok(photo.data.some(v=>v!==0));
 assert.throws(()=>decodePixelGrid(new Uint8Array(32)));
});
