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
 assert.equal(jobs['publicar-ota'].if,"github.event_name == 'push' || inputs.publish_ota");
 assert.ok(jobs['publicar-ota'].steps.some(s=>s.name==='Verificar configuracao de assinatura OTA'));
 assert.ok(jobs['publicar-ota'].steps.some(s=>s.run?.includes('Missing public OTA certificate')));
 for(const name of ['publish_ota','build_ios','build_android'])assert.equal(workflow.on.workflow_dispatch.inputs[name].default,true);
 assert.equal(jobs['gerar-ipa'].needs,undefined);
 assert.ok(jobs['publicar-ota'].steps.some(s=>s.run?.includes('verify-public-ota.mjs')));
});
