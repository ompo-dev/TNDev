/** Await the actual OS relocation before inspecting the destination. */
export async function verifiedMediaCopy(sourceSize:number,copy:()=>Promise<void>,readDestinationSize:()=>number,cleanup:()=>void){
 if(!Number.isSafeInteger(sourceSize)||sourceSize<=0)throw Error('Invalid media size');
 try{await copy();if(readDestinationSize()!==sourceSize)throw Error('Media copy did not match the original file size.');}
 catch(error){try{cleanup();}catch{/* Keep the original error. */}throw error;}
}
