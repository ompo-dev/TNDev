import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse} from 'yaml';
const w=parse(readFileSync(new URL('../.github/workflows/tndev-ci-cd.yml',import.meta.url),'utf8'));
const ipa=w.jobs['gerar-ipa'];
test('IPA stays independent, protects active builds and can select a recovery runner',()=>{
 assert.equal(w.concurrency,undefined);
 assert.equal(ipa.needs,undefined);
 assert.equal(ipa.concurrency['cancel-in-progress'],false);
 assert.ok(ipa.concurrency.group.includes('inputs.ios_runner'));
 assert.deepEqual(w.on.workflow_dispatch.inputs.ios_runner.options,['macos-26','macos-26-intel']);
 assert.ok(w.on.push['paths-ignore'].includes('docs/**'));
});
test('CAS restore falls back only within matching toolchain and host architecture',()=>{
 const restore=ipa.steps.find(s=>s.id==='ios-cas');
 assert.equal(restore.with.path,'build/CompilationCache.noindex');
 const keys=restore.with['restore-keys'].trim().split('\n');
 assert.equal(keys.length,2);
 for(const k of keys){assert.ok(k.includes('runner.arch'));assert.ok(k.includes('steps.ios-toolchain.outputs.id'));}
 assert.ok(ipa.steps.findIndex(s=>s.name==='Publicar release iOS')<ipa.steps.findIndex(s=>s.name==='Salvar cache de compilacao Xcode'));
});
test('release retries verify the existing tag and replace only its own artifacts',()=>{
 for(const [job,name] of [[ipa,'Publicar release iOS'],[w.jobs['gerar-apk'],'Publicar release Android']]){
  const script=job.steps.find(s=>s.name===name).run;
  assert.ok(script.includes('test "$TAG_SHA" = "$GITHUB_SHA"'));
  assert.ok(script.includes('gh release upload "$TAG"'));
  assert.ok(script.includes('--clobber'));
 }
 const publish=ipa.steps.find(s=>s.name==='Publicar release iOS').run;
 assert.ok(publish.includes('NEWEST'));
 assert.ok(publish.includes('--latest=false'));
 assert.ok(ipa.steps.find(s=>s.name==='Enviar IPA para download').with.overwrite);
});
