import * as SQLite from 'expo-sqlite';
import { noteSchema,folderSchema, type Snapshot } from '@/domains/notes';

let dbPromise:Promise<SQLite.SQLiteDatabase>|undefined;
function db(){
  return dbPromise??=(async()=>{
    const d=await SQLite.openDatabaseAsync('tndev.db');
    await d.execAsync(`
      PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS folders (id TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);
      PRAGMA user_version=1;
    `);
    return d;
  })().catch(e=>{dbPromise=undefined;throw e;});
}
export async function load():Promise<Snapshot>{
  const d=await db();
  const [notes,folders]=await Promise.all([
    d.getAllAsync<{payload:string}>('SELECT payload FROM notes'),
    d.getAllAsync<{payload:string}>('SELECT payload FROM folders'),
  ]);
  return {notes:notes.map(n=>noteSchema.parse(JSON.parse(n.payload))),folders:folders.map(f=>folderSchema.parse(JSON.parse(f.payload)))};
}
export async function save(value:Snapshot,previous:Snapshot){
  const d=await db();
  await d.withExclusiveTransactionAsync(async tx=>{
    for(const table of ['notes','folders'] as const){
      const before=new Map(previous[table].map(x=>[x.id,x]));
      const after=new Set(value[table].map(x=>x.id));
      for(const old of previous[table])if(!after.has(old.id))await tx.runAsync(`DELETE FROM ${table} WHERE id=?`,old.id);
      for(const item of value[table]){
        if(before.get(item.id)===item)continue;
        await tx.runAsync(`INSERT INTO ${table}(id,payload) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload`,item.id,JSON.stringify(item));
      }
    }
  });
}
