import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlurMask,paintBlur,blurPath,BLUR_COLS,BLUR_ROWS,markNoiseRange,binPeaks,meterPeak} from '../src/domains/pixelBrush.ts';
import {wavPeaks} from '../src/domains/wavPeaks.ts';
import {noiseWav} from '../src/domains/mediaMask.ts';
import {folderSchema,assertNote,newNote} from '../src/domains/notes.ts';
import {encodeVaultContent,decodeVaultContent} from '../src/domains/vaultMedia.ts';
import {dateISO,addDays} from '../src/core/date.ts';
test('blur follows the swept gesture and preserves previous coverage',()=>{
 const mask=createBlurMask();assert.equal(mask.length,BLUR_COLS*BLUR_ROWS);assert.equal(paintBlur(mask,480,340,50,50,350,50,20),true);assert.equal(mask[5*BLUR_COLS+20],1);assert.equal(mask[20*BLUR_COLS+20],0);const before=mask.slice();assert.equal(paintBlur(mask,480,340,50,50,350,50,20),false);assert.deepEqual(mask,before);assert.equal(paintBlur(mask,480,340,350,50,350,250,20),true);assert.equal(mask[20*BLUR_COLS+35],1);assert.match(blurPath(mask,480,340),/^M/);assert.equal(blurPath(createBlurMask(),480,340),'');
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
