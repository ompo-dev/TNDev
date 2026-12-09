export const remindersSupported=false;
export async function scheduleReminder(_id:string,_when:number){throw Error('Native notifications unavailable on web');}
export async function cancelReminder(_id:string){}
