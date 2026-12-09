import { snapshotSchema,type Snapshot } from '@/domains/notes';
const key='tndev:v1';
export async function load():Promise<Snapshot>{const raw=localStorage.getItem(key);return raw?snapshotSchema.parse(JSON.parse(raw)):{notes:[],folders:[]};}
export async function save(value:Snapshot,_previous:Snapshot){localStorage.setItem(key,JSON.stringify(snapshotSchema.parse(value)));}
