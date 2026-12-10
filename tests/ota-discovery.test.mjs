import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('manual and foreground discovery use the release endpoint by default, startup uses pending pointers only',()=>{
 const source=read('src/services/updates/temporaryOTA.ts');
 assert.match(source,/if \(options\.pendingOnly\) \{/);
 assert.doesNotMatch(source,/options\.pendingOnly \|\| !options\.pointerUrl/);
 assert.match(source,/await fetcher\(\x60\$\{pointerUrl\}\?_=/);
 assert.match(read('src/hooks/useOTAStartupUpdate.ts'),/pendingOnly: true/);
});
test('inaccessible private pointer is not reported as an inactive window',()=>{
 const source=read('src/services/updates/temporaryOTA.ts');
 assert.match(source,/response\.status === 404 \|\| response\.status === 401 \|\| response\.status === 403/);
 assert.match(source,/return \{ status: 'pointer-inaccessible' \}/);
 assert.match(read('src/components/organisms/UpdateSettings.tsx'),/case 'pointer-inaccessible':/);
});
