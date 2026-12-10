import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifiedMediaCopy} from '../src/domains/mediaCopy.ts';
test('async native copy finishes before verification, even with an initially empty destination',async()=>{
 let size=0,checked=false,cleaned=false,finish;
 const task=verifiedMediaCopy(2048,()=>new Promise(resolve=>{finish=()=>{size=2048;resolve();};}),()=>{checked=true;return size;},()=>{cleaned=true;});
 assert.equal(checked,false);finish();await task;assert.equal(checked,true);assert.equal(cleaned,false);
});
test('mismatches and copy rejection clean up without hiding original failure',async()=>{
 let cleaned=0;
 await assert.rejects(verifiedMediaCopy(100,async()=>{},()=>99,()=>cleaned++),/did not match/);
 await assert.rejects(verifiedMediaCopy(100,async()=>{throw Error('disk full');},()=>100,()=>{cleaned++;throw Error('cleanup');}),/disk full/);
 assert.equal(cleaned,2);
});
test('native picker and native note menu are real ExpoUI controls, not custom iOS overlays',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 assert.match(read('src/components/molecules/FolderColorPicker.ios.tsx'),/<ColorPicker[^>]+supportsOpacity=\{false\}/);
 assert.match(read('src/components/molecules/ActionMenu.tsx'),/if\(IOS_NATIVE_ENABLED&&embedded&&!disabled\).*<SwiftMenu/);
 assert.match(read('src/services/media.ts'),/await verifiedMediaCopy\(size,async\(\)=>\{await source.copy\(dest\)/);
});
