import { create } from 'zustand';
import { assertNote, assertFolder, assertFolderPlacement, type Note, type Folder, type Snapshot } from '@/domains/notes';
import * as repository from '@/data/repository';
type State=Snapshot&{status:'loading'|'ready'|'error';error:string|null;hydrate:()=>Promise<void>;putNote:(note:Note)=>Promise<void>;removeNote:(id:string)=>Promise<void>;putFolder:(folder:Folder)=>Promise<void>;removeFolder:(id:string)=>Promise<void>};
let queue:Promise<unknown>=Promise.resolve();let hydration:Promise<void>|null=null;
export const useNotes=create<State>((set,get)=>{
 const commit=(change:(current:Snapshot)=>Snapshot)=>{const operation=queue.then(async()=>{const s=get();if(s.status!=='ready')throw Error('Storage not ready');const previous={notes:s.notes,folders:s.folders};const next=change(previous);await repository.save(next,previous);set(next);});queue=operation.catch(()=>{});return operation;};
 return {notes:[],folders:[],status:'loading',error:null,
 hydrate:()=>{if(get().status==='ready')return Promise.resolve();if(hydration)return hydration;set({status:'loading',error:null});hydration=repository.load().then(s=>set({...s,status:'ready'})).catch(e=>set({status:'error',error:String(e)})).finally(()=>{hydration=null;});return hydration;},
 putNote:n=>commit(s=>{const note=assertNote(n);assertFolderPlacement(note,s.folders);return {...s,notes:[note,...s.notes.filter(x=>x.id!==note.id)]};}),
 removeNote:id=>commit(s=>({...s,notes:s.notes.filter(n=>n.id!==id)})),
 putFolder:f=>commit(s=>{const folder=assertFolder(f,s.folders,s.notes);return {...s,folders:[folder,...s.folders.filter(x=>x.id!==folder.id)]};}),
 removeFolder:id=>commit(s=>{if(s.notes.some(n=>n.folderId===id)||s.folders.some(f=>f.parentId===id))throw Error('Folder is not empty');return {...s,folders:s.folders.filter(f=>f.id!==id)};})
 };
});
