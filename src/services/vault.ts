import * as SecureStore from 'expo-secure-store';
import * as Auth from 'expo-local-authentication';
import {Platform} from 'react-native';
import {requireOptionalNativeModule} from 'expo';
import {AESEncryptionKey,AESSealedData,aesEncryptAsync,aesDecryptAsync} from 'expo-crypto';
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
  return {
    encrypt:async(text:string,id:string)=>'v2:'+(await aesEncryptAsync(new TextEncoder().encode(text),k,{additionalData:new TextEncoder().encode(id)})).combined('base64'),
    decrypt:async(sealed:string,id:string)=>new TextDecoder().decode(await aesDecryptAsync(AESSealedData.fromCombined(sealed.startsWith('v2:')?sealed.slice(3):sealed),k,{additionalData:new TextEncoder().encode(id)})),
  };
}
// Preserve previously encrypted notes: legacy key access still uses its
// original biometric restriction; no silent replacement of that key.
export async function openNoteVault(sealed:string){
 if(sealed.startsWith('v2:'))return openVault();
 await authenticateVault();
 const raw=await SecureStore.getItemAsync(legacyKey,legacyOptions);
 if(!raw)throw Error('Original biometric key unavailable. The note was not changed.');
 const old=await AESEncryptionKey.import(raw,'base64');
 return {decrypt:async(value:string,id:string)=>new TextDecoder().decode(await aesDecryptAsync(AESSealedData.fromCombined(value),old,{additionalData:new TextEncoder().encode(id)})),encrypt:async(text:string,id:string)=>(await aesEncryptAsync(new TextEncoder().encode(text),old,{additionalData:new TextEncoder().encode(id)})).combined('base64')};
}
