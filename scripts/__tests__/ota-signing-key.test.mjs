import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,verify} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {parseSigningKey,verifySigningKey} from '../ota-signing-key.mjs';
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const pem=privateKey.export({format:'pem',type:'pkcs8'}).toString();
test('PEM parser supports Windows, UTF-16 BOM, flattened and escaped line endings',()=>{
 const variants=[pem,pem.replace(/\n/g,'\r\n'),'\uFEFF'+pem,pem.replace(/\n/g,' '),pem.replace(/\n/g,'\\n'),JSON.stringify(pem),Buffer.concat([Buffer.from([255,254]),Buffer.from(pem,'utf16le')]),privateKey.export({format:'pem',type:'pkcs1'})];
 for(const variant of variants){const key=parseSigningKey(variant);assert.ok(verify('RSA-SHA256',Buffer.from('manifest'),publicKey,sign('RSA-SHA256',Buffer.from('manifest'),key)));}
});
test('rejects truncated, noncanonical and placeholder key material with safe errors',()=>{
 for(const bad of ['***','',pem.replace('-----END PRIVATE KEY-----',''),pem.replace(/\n[A-Za-z0-9+/]{64}\n/,'\n!\n'),'-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----'])assert.throws(()=>parseSigningKey(bad),/OTA signing key/);
});
test('rejects a key that does not match the embedded certificate',()=>{
 assert.throws(()=>verifySigningKey(privateKey,readFileSync(new URL('../../certs/ota-certificate.pem',import.meta.url))),/does not match/);
});
