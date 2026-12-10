import { z } from 'zod';
export const attachmentSchema = z.object({id:z.string(),kind:z.enum(['image','video','audio','document']),uri:z.string(),duration:z.number().optional(),name:z.string().max(255).optional(),mimeType:z.string().max(160).optional(),size:z.number().int().nonnegative().optional()});
export const scramblePointSchema=z.object({x:z.number().min(0).max(1),y:z.number().min(0).max(1),angle:z.number().min(-180).max(180)});
export type ScramblePoint=z.infer<typeof scramblePointSchema>;
export const noteSchema = z.object({id:z.string(),text:z.string(),folderId:z.string().nullable(),createdAt:z.number(),updatedAt:z.number(),pinned:z.boolean(),bookmarked:z.boolean(),fontSize:z.number().min(14).max(40),attachments:z.array(attachmentSchema),reminderAt:z.number().nullable(),sealed:z.string().nullable(),scramble:z.array(scramblePointSchema).max(240).optional(),mediaScramble:z.array(scramblePointSchema).max(24).optional(),mediaFragments:z.array(z.array(scramblePointSchema).length(9)).max(24).optional(),mediaDust:z.array(z.array(scramblePointSchema).min(1).max(408)).max(24).optional()});
export const folderSchema=z.object({id:z.string(),name:z.string().min(1),parentId:z.string().nullable(),bookmarked:z.boolean(),vault:z.boolean().default(false)});
export type Note=z.infer<typeof noteSchema>;
export type Folder=z.infer<typeof folderSchema>;
export type Attachment=z.infer<typeof attachmentSchema>;
export const snapshotSchema=z.object({notes:z.array(noteSchema),folders:z.array(folderSchema)});
export type Snapshot=z.infer<typeof snapshotSchema>;
export function newNote(id:string,folderId:string|null=null):Note { const now=Date.now(); return {id,text:'',folderId,createdAt:now,updatedAt:now,pinned:false,bookmarked:false,fontSize:18,attachments:[],reminderAt:null,sealed:null}; }
export function visibleNotes(notes:Note[],query='',folderId?:string|null){const q=query.trim().toLowerCase();return notes.filter(n=>(folderId===undefined||n.folderId===folderId)&&(!q||(!n.sealed&&n.text.toLowerCase().includes(q)))).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.createdAt-a.createdAt);}
export function assertNote(n:Note){const parsed=noteSchema.parse(n);if(parsed.sealed&&(parsed.text||parsed.attachments.length))throw new Error('Protected notes cannot store plaintext or unencrypted attachments');return parsed;}
export function assertFolderPlacement(note:Note,folders:Folder[]){if(note.folderId){const folder=folders.find(f=>f.id===note.folderId);if(!folder)throw Error('Folder missing');if(folder.vault&&!note.sealed)throw Error('Vault notes must be protected');}}
export function assertFolder(folder:Folder,folders:Folder[],notes:Note[]){const next=folderSchema.parse(folder);let p=next.parentId;const seen=new Set([next.id]);while(p){if(seen.has(p))throw Error('Folder cycle');seen.add(p);const parent=folders.find(x=>x.id===p);if(!parent)throw Error('Parent folder missing');if(parent.vault&&!next.vault)throw Error('A vault cannot contain an unprotected folder');p=parent.parentId;}if(next.vault&&(notes.some(n=>n.folderId===next.id&&!n.sealed)||folders.some(f=>f.parentId===next.id&&!f.vault)))throw Error('Move or protect existing items before making a vault');return next;}
export function dayLabel(ms:number){return new Date(ms).toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});}
