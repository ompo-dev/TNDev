import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('native tab scenes reserve all native safe-area edges exactly once',()=>{
 const ios=read('src/components/atoms/TabScene.ios.tsx');
 assert.ok(ios.includes('react-native-screens/experimental'));
 assert.ok(ios.includes('top:true,bottom:true,left:true,right:true'));
 const fallback=read('src/components/atoms/TabScene.tsx');
 assert.ok(fallback.includes("edges={['top','left','right']}"));
 const tabs=read('src/app/(tabs)/_layout.ios.tsx');
 assert.equal((tabs.match(/<NativeTabs.Trigger disableAutomaticContentInsets name=/g)||[]).length,4);
 for(const name of ['Feed','Folders','Settings','Search'])assert.ok(read('src/components/screens/'+name+'Screen.tsx').includes('<TabScene'));
});
