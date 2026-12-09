import {createPrivateKey,X509Certificate} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

// GitHub secrets may arrive with Windows line endings, BOM, escaped newlines
// or flattened PEM whitespace. Decode only the recognized unencrypted RSA
// envelope. Never log input, private key material or OpenSSL decoder context.
export function parseSigningKey(input){
 const bytes=Buffer.isBuffer(input)?input:Buffer.from(input,'utf8');
 let text;
 if(bytes[0]===0xff&&bytes[1]===0xfe)text=new TextDecoder('utf-16le').decode(bytes);
 else if(bytes[0]===0xfe&&bytes[1]===0xff)text=new TextDecoder('utf-16be').decode(bytes);
 else text=bytes.toString('utf8');
 text=text.replace(/^\uFEFF/,'').trim();
 if(text.startsWith('"')&&text.endsWith('"')){
  try{text=JSON.parse(text);}catch{throw Error('OTA signing key has invalid quoted encoding');}
 }
 if(typeof text!=='string')throw Error('OTA signing key must contain PEM text');
 text=text.replace(/\\r\\n|\\n|\\r/g,'\n').trim();
 const match=text.match(/^-----BEGIN (RSA PRIVATE KEY|PRIVATE KEY)-----([\s\S]+)-----END \1-----$/);
 if(!match)throw Error('OTA signing key is missing an unencrypted PKCS#1 or PKCS#8 PEM envelope. Re-enter the original PEM file as the repository secret.');
 const b64=match[2].replace(/\s/g,'');
 if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(b64)||!b64)throw Error('OTA signing key PEM body has invalid Base64');
 const der=Buffer.from(b64,'base64');
 if(der.toString('base64')!==b64)throw Error('OTA signing key PEM body is not canonical Base64');
 let key;
 try{key=createPrivateKey({key:der,format:'der',type:match[1]==='RSA PRIVATE KEY'?'pkcs1':'pkcs8'});}
 catch{throw Error('OTA signing key DER cannot be decoded; secret may be incomplete or corrupted. Re-enter the original PEM file.');}
 if(key.asymmetricKeyType!=='rsa'||(key.asymmetricKeyDetails?.modulusLength??0)<2048)throw Error('OTA signing key must be RSA with at least 2048 bits');
 return key;
}
export function verifySigningKey(key,certificate){
 const cert=new X509Certificate(certificate);
 if(!cert.checkPrivateKey(key))throw Error('OTA signing key does not match the embedded public certificate. Do not rotate the existing certificate.');
 return key;
}
export async function readSigningKey(filename,certificatePath='certs/ota-certificate.pem'){
 return verifySigningKey(parseSigningKey(await readFile(filename)),await readFile(certificatePath));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{
  const value=process.env.OTA_SIGNING_KEY;
  if(!value)throw Error('Missing TNDEV_OTA_SIGNING_KEY');
  verifySigningKey(parseSigningKey(value),await readFile('certs/ota-certificate.pem'));
  console.log('OTA signing key decoded and matches the public certificate.');
 }catch(error){console.error('::error::'+error.message);process.exitCode=1;}
}
