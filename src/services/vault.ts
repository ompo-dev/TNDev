import * as SecureStore from 'expo-secure-store';
import * as Auth from 'expo-local-authentication';
import {Platform} from 'react-native';
import {requireOptionalNativeModule} from 'expo';
import {AESEncryptionKey,AESSealedData,aesEncryptAsync,aesDecryptAsync} from 'expo-crypto';
import {parseSealed,serializeSealed} from '@/domains/vaultEncoding';
import {unwrapMediaSealed} from '@/domains/vaultMedia';
const legacyKey='tndev.vault.v1';
const legacyOptions={requireAuthentication:true,authenticationPrompt:'Reveal protected note',keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY};
const nativeKey=requireOptionalNativeModule<{getOrCreate:(create:boolean)=>Promise<string>}>('TNDevVaultKey');
export async function authenticateVault(prompt='Unlock TNDev'){
 const level=await Auth.getEnrolledLevelAsync();
 if(level===Auth.SecurityLevel.NONE)throw Error('Set a device passcode or secure biometric first.');
 const r=await Auth.authenticateAsync({promptMessage:prompt,disableDeviceFallback:false,fallbackLabel:'Use device passcode',biometricsSecurityLevel:'strong'});
 if(!r.success)throw Error('Authentication cancelled or unavailable');
}
let opening:Promise<Awaited<ReturnType<typeof AESEncryptionKey.generate>>>|null=null;
async function key(create:boolean){
 if(opening)return opening;
 opening=(async()=>{if(!nativeKey)throw Error('Install a TNDev native build with vault support.');if(Platform.OS==='android')await authenticateVault();return AESEncryptionKey.import(await nativeKey.getOrCreate(create),'base64');})();
 try{return await opening;}finally{opening=null;}
}
export const vaultSupported=nativeKey!==null;
export async function openVault(create=false){
  const k=await key(create);
  return makeSession(k,'v2');
}
function makeSession(k:Awaited<ReturnType<typeof AESEncryptionKey.generate>>,version:'v1'|'v2'){
 const decrypt=async(sealed:string,id:string)=>{
  const parsed=parseSealed(sealed);
  if(parsed.version!==version)throw Error('Note key version does not match');
  return new TextDecoder().decode(await aesDecryptAsync(AESSealedData.fromCombined(parsed.payload),k,{additionalData:new TextEncoder().encode(id)}));
 };
 const decryptBytes=async(value:Uint8Array,id:string)=>aesDecryptAsync(AESSealedData.fromCombined(value),k,{additionalData:new TextEncoder().encode(id)});
 const encryptBytes=async(bytes:Uint8Array,id:string)=>{
  const data=await aesEncryptAsync(bytes,k,{additionalData:new TextEncoder().encode(id)});
  const value=await data.combined('bytes');
  const check=await decryptBytes(value,id);
  if(check.length!==bytes.length||!check.every((v,i)=>v===bytes[i]))throw Error('Protected media encryption verification failed');
  return value;
 };
 return {decrypt,decryptBytes,encryptBytes,encrypt:async(text:string,id:string)=>{
  const data=await aesEncryptAsync(new TextEncoder().encode(text),k,{additionalData:new TextEncoder().encode(id)});
  const sealed=await serializeSealed(data.combined('base64'),version);
  if(await decrypt(sealed,id)!==text)throw Error('Encryption verification failed. The original note was not changed.');
  return sealed;
 }};
}
// Preserve previously encrypted notes: legacy key access still uses its
// original biometric restriction; no silent replacement of that key.
export async function openNoteVault(sealed:string){
 if(parseSealed(unwrapMediaSealed(sealed)).version==='v2')return openVault();
 await authenticateVault();
 const raw=await SecureStore.getItemAsync(legacyKey,legacyOptions);
 if(!raw)throw Error('Original biometric key unavailable. The note was not changed.');
 const old=await AESEncryptionKey.import(raw,'base64');
 return makeSession(old,'v1');
}
