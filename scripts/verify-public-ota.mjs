import {createHash,verify,X509Certificate} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

export async function verifyPublicOta({origin,runtimeVersion,updateId,fetchImpl=fetch,certificate}){
  if(!/^https:\/\/[a-z0-9-]+\.(?:trycloudflare\.com|tunnelmole\.net)$/i.test(origin))throw Error('Unexpected OTA origin');
  const download=async(url,options={})=>fetchImpl(url,{...options,redirect:'error',signal:AbortSignal.timeout(60000)});
  for(const platform of ['ios','android']){
    const response=await download(origin+'/api/manifest',{headers:{'expo-platform':platform,'expo-runtime-version':runtimeVersion,'expo-protocol-version':'1',accept:'application/expo+json'}});
    if(!response.ok||response.headers.get('expo-protocol-version')!=='1')throw Error(platform+' manifest protocol invalid: '+response.status);
    const body=Buffer.from(await response.arrayBuffer());
    if(certificate){
      const header=response.headers.get('expo-signature')||'';
      const signature=header.match(/sig="([^"]+)"/)?.[1];
      if(!signature||!verify('RSA-SHA256',body,new X509Certificate(certificate).publicKey,Buffer.from(signature,'base64')))throw Error(platform+' manifest signature invalid');
    }
    const manifest=JSON.parse(body.toString('utf8'));
    if(manifest.id!==updateId||manifest.runtimeVersion!==runtimeVersion||!Array.isArray(manifest.assets))throw Error(platform+' manifest does not match expected update');
    const asset=manifest.launchAsset;
    if(!asset||new URL(asset.url).origin!==origin||new URL(asset.url).pathname!=='/api/assets'||typeof asset.hash!=='string')throw Error(platform+' invalid launch asset');
    const bundle=await download(asset.url);
    if(!bundle.ok)throw Error(platform+' launch asset HTTP '+bundle.status);
    const bytes=Buffer.from(await bundle.arrayBuffer());
    if(createHash('sha256').update(bytes).digest('base64url')!==asset.hash)throw Error(platform+' launch asset hash mismatch');
    console.log(platform+' OTA manifest and launch asset verified ('+bytes.length+' bytes)');
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const [origin,runtimeVersion,updateId,certificatePath]=process.argv.slice(2);
  const certificate=certificatePath?await readFile(certificatePath):undefined;
  verifyPublicOta({origin,runtimeVersion,updateId,certificate}).catch(error=>{console.error(error.message);process.exitCode=1;});
}
