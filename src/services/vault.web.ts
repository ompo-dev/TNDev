export const vaultSupported=false;
export async function authenticateVault(_prompt?:string):Promise<void>{throw Error('Device authentication requires a native build');}
export async function openNoteVault(_sealed:string){return openVault();}
export async function openVault(_create=false):Promise<{encrypt:(text:string,id:string)=>Promise<string>;decrypt:(sealed:string,id:string)=>Promise<string>}>{throw Error('Protected notes require native secure storage');}
