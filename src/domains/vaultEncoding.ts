// Keep version/key selection separate from the encoded payload.
export function parseSealed(value:string){
 const version=value.startsWith('v2:')?'v2':'v1';
 const payload=version==='v2'?value.slice(3):value;
 if(payload==='[object Promise]')throw Error('This note was saved by an earlier encryption bug without ciphertext. It has been preserved. Recovery requires a backup containing the original text.');
 if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(payload)||payload.length<40)throw Error('The encrypted note is incomplete or invalid. Its stored data has not been changed.');
 return {version,payload};
}
export async function serializeSealed(value:Promise<string>,version:'v1'|'v2'){
 const payload=await value;
 if(typeof payload!=='string')throw Error('Encryption returned invalid data');
 const sealed=version==='v2'?'v2:'+payload:payload;
 parseSealed(sealed);
 return sealed;
}
