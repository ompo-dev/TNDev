import * as SecureStore from 'expo-secure-store';
import * as Auth from 'expo-local-authentication';
import {AESEncryptionKey,AESSealedData,aesEncryptAsync,aesDecryptAsync} from 'expo-crypto';
const keyName='tndev.vault.v1';
const options={requireAuthentication:true,authenticationPrompt:'Reveal protected note',keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY};
async function authenticate(){const r=await Auth.authenticateAsync({promptMessage:'Protect or reveal note',disableDeviceFallback:false});if(!r.success)throw Error('Authentication cancelled');}
async function key(create:boolean){await authenticate();let raw=await SecureStore.getItemAsync(keyName,options);if(!raw){if(!create)throw Error('Vault key unavailable');const k=await AESEncryptionKey.generate();raw=await k.encoded('base64');await SecureStore.setItemAsync(keyName,raw,options);}return AESEncryptionKey.import(raw,'base64');}
export const vaultSupported=true;
export async function openVault(create=false){
  const k=await key(create);
  return {
    encrypt:async(text:string,id:string)=>(await aesEncryptAsync(new TextEncoder().encode(text),k,{additionalData:new TextEncoder().encode(id)})).combined('base64'),
    decrypt:async(sealed:string,id:string)=>new TextDecoder().decode(await aesDecryptAsync(AESSealedData.fromCombined(sealed),k,{additionalData:new TextEncoder().encode(id)})),
  };
}
