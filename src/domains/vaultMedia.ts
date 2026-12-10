import {z} from 'zod';
export const MEDIA_CHUNK=256*1024;
export const MEDIA_OVERHEAD=28;
export const MAX_MEDIA_SIZE=100*1024*1024;
export const MAX_MEDIA_COUNT=24;
export const MAX_MEDIA_TOTAL=250*1024*1024;
const identifier=z.string().regex(/^[a-zA-Z0-9-]{1,80}$/);
export const vaultMediaRefSchema=z.object({id:identifier,kind:z.enum(['image','video','audio','document']),fileId:identifier,extension:z.string().regex(/^\.[a-zA-Z0-9]{1,10}$/),size:z.number().int().positive().max(MAX_MEDIA_SIZE),duration:z.number().nonnegative().optional(),name:z.string().max(255).optional(),mimeType:z.string().max(160).optional(),waveform:z.array(z.number().min(0).max(1)).length(68).optional()});
export type VaultMediaRef=z.infer<typeof vaultMediaRefSchema>;
export const vaultContentSchema=z.object({version:z.literal(1),title:z.string().max(160).optional(),text:z.string(),media:z.array(vaultMediaRefSchema).max(MAX_MEDIA_COUNT)}).superRefine((v,ctx)=>{if(new Set(v.media.map(m=>m.id)).size!==v.media.length||new Set(v.media.map(m=>m.fileId)).size!==v.media.length||v.media.reduce((n,m)=>n+m.size,0)>MAX_MEDIA_TOTAL)ctx.addIssue({code:'custom',message:'Invalid protected media manifest'});});
export const mediaAAD=(noteId:string,ref:VaultMediaRef,index:number)=>JSON.stringify(['tndev-media-v1',noteId,ref.id,ref.fileId,index,ref.size]);
export const mediaCipherSize=(size:number)=>size+Math.ceil(size/MEDIA_CHUNK)*MEDIA_OVERHEAD;
export const isMediaSealed=(sealed:string)=>sealed.startsWith('v3:');
export const unwrapMediaSealed=(sealed:string)=>isMediaSealed(sealed)?'v2:'+sealed.slice(3):sealed;
export function encodeVaultContent(text:string,media:VaultMediaRef[],title?:string){return JSON.stringify(vaultContentSchema.parse({version:1,text,media,title}));}
export function decodeVaultContent(text:string){return vaultContentSchema.parse(JSON.parse(text));}
