import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse} from 'yaml';
const workflow=parse(readFileSync(new URL('../.github/workflows/tndev-ci-cd.yml',import.meta.url),'utf8'));
test('OTA preparation and publication never depend on native binaries',()=>{
 const jobs=workflow.jobs;
 assert.equal(jobs['preparar-ota'].needs,undefined);
 assert.ok(!jobs['preparar-ota'].if.includes('TNDEV_OTA_ENABLED'));
 assert.deepEqual([...jobs['publicar-ota'].needs].sort(),['preparar-ota','testar','validar']);
 assert.ok(jobs['publicar-ota'].if.includes("vars.TNDEV_OTA_ENABLED == 'true'"));
 assert.equal(jobs['gerar-ipa'].needs,undefined);
 assert.ok(jobs['publicar-ota'].steps.some(s=>s.run?.includes('verify-public-ota.mjs')));
});
