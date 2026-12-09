import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse} from 'yaml';
const workflow=parse(readFileSync(new URL('../.github/workflows/tndev-ci-cd.yml',import.meta.url),'utf8'));
test('OTA preparation and publication never depend on native binaries',()=>{
 const jobs=workflow.jobs;
 assert.equal(jobs['preparar-ota'].needs,undefined);
 assert.equal(jobs['preparar-ota'].if,undefined);
 assert.deepEqual([...jobs['publicar-ota'].needs].sort(),['preparar-ota','testar','validar']);
 assert.equal(jobs['publicar-ota'].if,undefined);
 assert.ok(jobs['publicar-ota'].steps.some(s=>s.name==='Verificar configuracao de assinatura OTA'));
 assert.ok(jobs['publicar-ota'].steps.some(s=>s.run?.includes('Missing public OTA certificate')));
 for(const name of ['publish_ota','build_ios','build_android'])assert.ok(!(name in workflow.on.workflow_dispatch.inputs));
 assert.equal(jobs['gerar-ipa'].needs,undefined);
 assert.ok(jobs['publicar-ota'].steps.some(s=>s.run?.includes('verify-public-ota.mjs')));
});
test('every push and manual dispatch must schedule every delivery path; no optional skip switches',()=>{
 assert.deepEqual(Object.keys(workflow.on.workflow_dispatch.inputs).sort(),['ios_cold_build','ios_runner']);
 for(const name of ['validar','testar','preparar-ota','publicar-ota','gerar-ipa','gerar-apk']){
  assert.ok(workflow.jobs[name],name);
  assert.equal(workflow.jobs[name].if,undefined,name+' must not be conditionally disabled');
 }
});
test('Cloudflare follows the proven Openfy four-attempt cooldown loop without other tunnel providers',()=>{
 const run=workflow.jobs['publicar-ota'].steps.find(s=>s.name==='Abrir janela OTA por 10 minutos').run;
 const start=run.indexOf('for attempt in $(seq 1 4); do');
 const end=run.indexOf('if [ -z "$PUBLIC_TUNNEL_URL" ]; then',start);
 assert.ok(start>=0&&end>start);
 const loop=run.slice(start,end);
 assert.ok(!/tunnelmole/i.test(run));
 assert.equal((loop.match(/\bbreak\b/g)||[]).length,1,'only successful health verification may break the primary loop');
 assert.ok(loop.includes('tunnelRetryDelaySeconds'));
 assert.ok(loop.includes('sleep "$RETRY_DELAY"'));
 assert.ok(loop.indexOf('wait-for-ota-health.mjs')<loop.indexOf('break'));
 assert.ok(run.indexOf('verify-public-ota.mjs')<run.indexOf('--active true'));
});
