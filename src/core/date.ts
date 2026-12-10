export function dateISO(d:Date){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
export function todayISO(){return dateISO(new Date());}
export function addDays(iso:string,delta:number){const [y,m,d]=iso.split('-').map(Number);return dateISO(new Date(y,m-1,d+delta,12));}
export function dayLabel(iso:string){if(iso===todayISO())return 'Today';if(iso===addDays(todayISO(),-1))return 'Yesterday';const [y,m,d]=iso.split('-').map(Number);return new Date(y,m-1,d,12).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});}
