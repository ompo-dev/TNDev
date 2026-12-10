import test from 'node:test';
import assert from 'node:assert/strict';
import {projectBlocks,setSelectionFontSize,clearFontSizes,scrambleGlyphs} from '../src/domains/editorBlocks.ts';
import {inlineMarkdown} from '../src/domains/markdown.ts';
import {shuffledIndices,noiseWav} from '../src/domains/mediaMask.ts';
import {newNote,assertNote,visibleNotes} from '../src/domains/notes.ts';
import {encodeVaultContent,decodeVaultContent} from '../src/domains/vaultMedia.ts';
test('font formatting only affects selected text, with repeated resize and global reset',()=>{
 const original='Hello **world** today';
 const local=setSelectionFontSize(original,0,6,11,30);
 assert.equal(projectBlocks(local)[0].display,'Hello world today');
 assert.equal(projectBlocks(local)[0].runs.find(r=>r.text==='world').fontSize,30);
 assert.equal(projectBlocks(local)[0].runs.find(r=>r.text==='world').kind,'bold');
 assert.equal(inlineMarkdown(local).find(r=>r.text==='world').fontSize,30);
 assert.equal(scrambleGlyphs(local,18).find(g=>g.letter==='w').size,30);
 const again=setSelectionFontSize(local,0,6,11,24);
 assert.equal(projectBlocks(again)[0].display,'Hello world today');
 assert.equal(projectBlocks(again)[0].runs.find(r=>r.text==='world').fontSize,24);
 assert.equal(clearFontSizes(again),original);
 assert.equal(setSelectionFontSize(original,0,0,0,24),original);
});
test('media shuffle is a deterministic bijection and noise is actual bounded PCM',()=>{
 const order=shuffledIndices(96,123);
 assert.deepEqual([...order].sort((a,b)=>a-b),Array.from({length:96},(_,i)=>i));
 assert.notDeepEqual(order,shuffledIndices(96,124));
 assert.deepEqual(order,shuffledIndices(96,123));
 const wav=noiseWav(1,22050,123),v=new DataView(wav.buffer);
 assert.equal(v.getUint32(40,true),44100);
 assert.equal(v.getUint16(34,true),16);
 let sum=0,min=0,max=0;
 for(let i=44;i<wav.length;i+=2){const s=v.getInt16(i,true);sum+=s;min=Math.min(min,s);max=Math.max(max,s);}
 assert.ok(min<-2000&&max>2000&&min>=-2600&&max<=2600);
 assert.ok(Math.abs(sum/22050)<100);
});
test('title is searchable in plaintext and protected title is only in the encrypted payload',()=>{
 const n={...newNote('note-1'),title:'My title'};
 assert.equal(visibleNotes([n],'my title').length,1);
 assert.throws(()=>assertNote({...n,sealed:'v3:ciphertext'}));
 const content=decodeVaultContent(encodeVaultContent('Body',[],n.title));
 assert.equal(content.title,n.title);
 assert.equal(decodeVaultContent(encodeVaultContent('Old',[])).title,undefined);
});
