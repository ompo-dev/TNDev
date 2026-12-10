import type {Attachment,Note} from './notes.ts';
export const ATTACHMENT_URI='tndev-attachment:';
export type MediaKind=Attachment['kind'];
export const mediaLabels:Record<MediaKind,string>={image:'Photo',video:'Video',audio:'Audio',document:'Document'};
const pattern=/^!?\[([^\]\r\n]*)\]\(tndev-attachment:([a-zA-Z0-9-]{1,80})\)[ \t]*$/;
export function parseAttachmentLine(raw:string){const match=pattern.exec(raw);return match?{id:match[2],label:match[1]}:null;}
export function safeWebUrl(raw:string){
 try{const url=new URL(raw.trim());return (url.protocol==='https:'||url.protocol==='http:')&&url.hostname&&!url.username&&!url.password?url.href:null;}catch{return null;}
}
export function parseLinkLine(raw:string){
 const m=/^\[([^\]\r\n]+)\]\((https?:\/\/[^\s)]+)\)[ \t]*$/i.exec(raw);
 if(m){const url=safeWebUrl(m[2]);return url?{label:m[1],url}:null;}
 if(/^https?:\/\/\S+[ \t]+$/i.test(raw)){const url=safeWebUrl(raw);return url?{label:raw.trim(),url}:null;}
 return null;
}
export function linkMarkdown(label:string,url:string){
 const target=safeWebUrl(url);if(!target)throw Error('Enter a valid HTTP or HTTPS URL');
 const title=label.replace(/[\[\]\r\n]/g,' ').trim()||target;
 return '['+title.replace(/\]/g,'%5D')+']('+target.replace(/\(/g,'%28').replace(/\)/g,'%29')+')';
}
export function attachmentMarkdown(item:Attachment){
 if(!/^[a-zA-Z0-9-]{1,80}$/.test(item.id))throw Error('Invalid attachment ID');
 return (item.kind==='image'?'!':'')+'['+mediaLabels[item.kind]+']('+ATTACHMENT_URI+item.id+')';
}
function refs(source:string){
 let fence=false;
 return source.split('\n').map((line,index)=>{
  if(/^\s*(?:\x60{3,}|~{3,})/.test(line)){fence=!fence;return null;}
  const value=fence?null:parseAttachmentLine(line);
  return value?{...value,index}:null;
 }).filter((v):v is NonNullable<typeof v>=>v!==null);
}
export function attachmentIds(source:string){return refs(source).map(r=>r.id);}
export function withoutAttachmentBlocks(source:string){const indexes=new Set(refs(source).map(r=>r.index));return source.split('\n').filter((_,i)=>!indexes.has(i)).join('\n');}
export function ensureAttachmentBlocks(source:string,attachments:Attachment[]){
 const existing=new Set(attachmentIds(source));const pending=attachments.filter(a=>!existing.has(a.id)).map(attachmentMarkdown);
 if(!pending.length)return source;
 // An unfinished fenced code block must not swallow attachment references.
 const lines=source.split('\n');let fence:string|null=null;let opened=-1;
 for(let i=0;i<lines.length;i++){const m=/^\s*(\x60{3,}|~{3,})/.exec(lines[i]);if(!m)continue;if(!fence){fence=m[1];opened=i;}else if(m[1][0]===fence[0]&&m[1].length>=fence.length){fence=null;opened=-1;}}
 if(fence){lines.splice(opened,0,...pending);return lines.join('\n');}
 return [...(source?[source]:[]),...pending].join('\n');
}
export function insertAttachmentBlocks(source:string,items:Attachment[],after:number){
 if(!items.length)return source;
 const lines=source.split('\n'),at=Math.max(0,Math.min(lines.length,after+1));
 if(!source.trim()&&lines.length===1)return [...items.map(attachmentMarkdown),''].join('\n');
 let insert=at;let fence=false;
 for(let i=0;i<at;i++)if(/^\s*(?:\x60{3,}|~{3,})/.test(lines[i]))fence=!fence;
 if(fence){while(insert<lines.length&&!/^\s*(?:\x60{3,}|~{3,})/.test(lines[insert]))insert++;if(insert===lines.length)return ensureAttachmentBlocks(source,items);insert++;}
 lines.splice(insert,0,...items.map(attachmentMarkdown));if(insert+items.length===lines.length)lines.push('');
 return lines.join('\n');
}
export function reconcileAttachmentBlocks(note:Note,text:string):Note{
 const before=new Set(attachmentIds(note.text)),after=new Set(attachmentIds(text));
 const ids=new Set(note.attachments.filter(a=>!before.has(a.id)||after.has(a.id)).map(a=>a.id));
 const keep=note.attachments.map((a,i)=>({a,i})).filter(v=>ids.has(v.a.id));
 return {...note,text,attachments:keep.map(v=>v.a),mediaScramble:note.mediaScramble?.filter((_,i)=>keep.some(v=>v.i===i)),mediaFragments:note.mediaFragments?.filter((_,i)=>keep.some(v=>v.i===i)),mediaDust:note.mediaDust?.filter((_,i)=>keep.some(v=>v.i===i))};
}
