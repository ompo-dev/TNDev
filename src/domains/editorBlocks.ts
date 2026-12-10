import {parseMarkdownLines,type MarkdownLine,type InlinePart} from './markdown.ts';
import {parseAttachmentLine,parseLinkLine} from './editorMedia.ts';

type Run=InlinePart&{fontSize?:number}&{start:number;end:number;contentStart:number;contentEnd:number;displayStart:number;displayEnd:number};
export type EditorBlock={index:number;raw:string;prefix:string;kind:MarkdownLine['kind']|'attachment'|'link';level?:number;checked?:boolean;marker?:string;content:string;display:string;runs:Run[];attachmentId?:string;url?:string};
const inlinePattern=/(<tn-size n="(?:1[4-9]|[23][0-9]|40)">[^\n]*?<\/tn-size>|\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|\x60[^\x60\n]+\x60|\[[^\]\n]+\]\([^\n)]+\)|\*[^*\n]+\*|_[^_\n]+_)/g;
export function projectBlocks(source:string):EditorBlock[]{
 const parsed=new Map(parseMarkdownLines(source).map(x=>[x.index,x]));
 return source.split('\n').map((raw,index)=>{
  const line=parsed.get(index);
  const attachment=line&&line.kind!=='code'?parseAttachmentLine(raw):null;
  const link=line&&line.kind!=='code'?parseLinkLine(raw):null;
  if(attachment)return {index,raw,prefix:'',kind:'attachment',content:attachment.label,display:attachment.label,runs:[],attachmentId:attachment.id};
  if(link)return {index,raw,prefix:'',kind:'link',content:link.label,display:link.label,runs:[],url:link.url};
  let kind:EditorBlock['kind']=line?.kind??'code',prefix='',level=line?.level,checked=line?.checked,marker=line?.marker;
  const task=/^(\s*[-*+]\s+\[[ xX]\](?:[ \t]+|$))/.exec(raw);
  const heading=/^(#{1,6})[ \t]+/.exec(raw);
  const list=/^(\s*[-*+][ \t]+|\s*\d+[.)][ \t]+)/.exec(raw);
  const quote=/^\s*>[ \t]?/.exec(raw);
  if(kind==='task'&&task)prefix=task[1];
  else if(kind==='heading'&&heading)prefix=heading[0];
  else if(kind==='bullet'||kind==='ordered'){prefix=list?.[0]??'';if(!prefix)kind='text';}
  else if(kind==='quote'&&quote)prefix=quote[0];
  else if(kind==='heading')kind='text'; // '#' only is still an unfinished command
  const content=raw.slice(prefix.length);let runs:Run[]=[],display='',cursor=0;
  const add=(kind:InlinePart['kind'],start:number,end:number,contentStart=start,contentEnd=end,fontSize?:number)=>{
   const text=content.slice(contentStart,contentEnd),displayStart=display.length;display+=text;
   runs.push({kind,text,fontSize,start,end,contentStart,contentEnd,displayStart,displayEnd:display.length});
  };
  if(kind==='code'||kind==='rule'){add('plain',0,content.length);}
  else{
   for(const m of content.matchAll(inlinePattern)){const start=m.index!,token=m[0],end=start+token.length;if(start>cursor)add('plain',cursor,start);
    if(token.startsWith('<tn-size ')){const open=token.indexOf('>')+1,inner=token.slice(open,-10),n=Number(/n="(\d+)"/.exec(token)?.[1]);const marks=/^(\*\*|__|~~|\*|_|\x60)(.+)\1$/.exec(inner);const k=marks?(marks[1]==='~~'?'strike':marks[1]==='\x60'?'code':marks[1].length===2?'bold':'italic'):'plain';const m=marks?.[1].length??0;add(k,start,end,start+open+m,end-10-m,n);}
    else if(token.startsWith('['))add('link',start,end,start+1,start+token.indexOf(']'));
    else {const n=token.startsWith('**')||token.startsWith('__')||token.startsWith('~~')?2:1;add(token.startsWith('~~')?'strike':token.startsWith('\x60')?'code':n===2?'bold':'italic',start,end,start+n,end-n);}
    cursor=end;
   }
   if(cursor<content.length)add('plain',cursor,content.length);
  }
  return {index,raw,prefix,kind,level,checked,marker,content,display,runs};
 });
}
export function displayOffset(block:EditorBlock,rawOffset:number){
 const pos=Math.max(0,rawOffset-block.prefix.length);
 for(const r of block.runs){if(pos<=r.end)return r.displayStart+Math.max(0,Math.min(r.text.length,pos-r.contentStart));}
 return block.display.length;
}
// The lock animation operates on rendered text, never on Markdown syntax or
// private attachment IDs. Fenced code delimiters are not visible characters.
export function scrambleDisplay(source:string){
 const visible=new Set(parseMarkdownLines(source).map(l=>l.index));
 return projectBlocks(source).filter(b=>visible.has(b.index)&&b.kind!=='attachment').map(b=>{
  if(b.kind==='rule')return '────────';
  const marker=b.kind==='task'?(b.checked?'✓ ':'○ '):b.kind==='bullet'?'• ':b.kind==='ordered'?(b.marker??'1.')+' ':b.kind==='quote'?'│ ':'';
  return marker+b.display;
 }).join('\n');
}
export type ScrambleGlyph={letter:string;weight?:'700';italic?:boolean;strike?:boolean;size:number;accent?:boolean};
export function scrambleGlyphs(source:string,fontSize:number):ScrambleGlyph[]{
 const visible=new Set(parseMarkdownLines(source).map(l=>l.index));
 const blocks=projectBlocks(source).filter(b=>visible.has(b.index)&&b.kind!=='attachment');
 const glyphs:ScrambleGlyph[]=[];
 const split=(value:string)=>typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(value),v=>v.segment):Array.from(value);
 for(const [i,b] of blocks.entries()){
  if(i)glyphs.push({letter:'\n',size:fontSize});
  const size=b.kind==='heading'?fontSize+Math.max(1,5-(b.level??1))*2:fontSize;
  const marker=b.kind==='task'?(b.checked?'✓ ':'○ '):b.kind==='bullet'?'• ':b.kind==='ordered'?(b.marker??'1.')+' ':b.kind==='quote'?'│ ':'';
  for(const letter of split(marker))glyphs.push({letter,size,accent:b.kind==='task'});
  const runs=b.kind==='rule'?[{text:'────────',kind:'plain'}]:b.runs.length?b.runs:[{text:b.display,kind:b.kind==='link'?'link':'plain'}];
  for(const run of runs)for(const letter of split(run.text))glyphs.push({letter,size:('fontSize' in run?run.fontSize as number|undefined:undefined)??size,weight:b.kind==='heading'||run.kind==='bold'?'700':undefined,italic:run.kind==='italic',strike:run.kind==='strike'||Boolean(b.checked),accent:run.kind==='link'});
 }
 return glyphs;
}
function sourceOffset(block:EditorBlock,offset:number,side:'left'|'right'){
 const n=Math.max(0,Math.min(block.display.length,offset));
 for(const r of block.runs){if(n<r.displayEnd&&n>=r.displayStart)return block.prefix.length+(n===r.displayStart&&side==='left'?r.start:r.contentStart+n-r.displayStart);
  if(n===r.displayEnd&&side==='left')return block.prefix.length+r.end;}
 return block.raw.length;
}
export function editBlockDisplay(source:string,index:number,nextDisplay:string){
 const lines=source.split('\n'),block=projectBlocks(source)[index];if(!block)return {source,index,caret:0};
 if(block.kind==='attachment'||block.kind==='link')return {source,index,caret:0};
 const prev=block.display;
 let start=0;while(start<prev.length&&start<nextDisplay.length&&prev[start]===nextDisplay[start])start++;
 let end=prev.length,tail=nextDisplay.length;while(end>start&&tail>start&&prev[end-1]===nextDisplay[tail-1]){end--;tail--;}
 const inserted=nextDisplay.slice(start,tail);
 // Keep existing inline marks when editing their interior; remove delimiters
 // only when the entire formatted run is removed.
 let from=sourceOffset(block,start,'right'),to=sourceOffset(block,end,'left');
 if(start===end){from=to=sourceOffset(block,start,'left');}
 else for(const r of block.runs){if(start<=r.displayStart&&end>=r.displayEnd){from=Math.min(from,block.prefix.length+r.start);to=Math.max(to,block.prefix.length+r.end);}}
 if(start===0&&end===prev.length&&nextDisplay===''){from=block.prefix.length;to=block.raw.length;}
 let raw=block.raw.slice(0,from)+inserted+block.raw.slice(to);
 if(/^\s*[-*+]\s+\[[ xX]\]$/.test(raw))raw+=' ';
 lines[index]=raw;
 const result=lines.join('\n'),pieces=raw.slice(0,from+inserted.length).split('\n');
 const target=index+pieces.length-1,projected=projectBlocks(result)[target];
 return {source:result,index:target,caret:displayOffset(projected,pieces.at(-1)!.length)};
}
export function splitEditorBlock(source:string,index:number,start:number,end=start){
 const lines=source.split('\n'),block=projectBlocks(source)[index];if(!block)return {source,index,caret:0};
 if(block.kind==='attachment'||block.kind==='link'||block.kind==='rule'){lines.splice(index+1,0,'');return {source:lines.join('\n'),index:index+1,caret:0};}
 if(!block.display.trim()&&block.prefix){lines[index]='';return {source:lines.join('\n'),index,caret:0};}
 const a=sourceOffset(block,start,'left'),b=sourceOffset(block,end,'left');
 const prefix=block.kind==='task'?block.prefix.replace(/\[[ xX]\]/,'[ ]').trimEnd()+' ':block.kind==='ordered'?block.prefix.replace(/\d+/,v=>String(Number(v)+1)):block.kind==='bullet'||block.kind==='quote'?block.prefix:'';
 // Split through inline markup by closing/reopening a mark at the caret.
 const run=block.runs.find(r=>r.kind!=='plain'&&start>r.displayStart&&end<r.displayEnd);
 const closing=run?block.content.slice(run.contentEnd,run.end):'';
 const opening=run?block.content.slice(run.start,run.contentStart):'';
 lines.splice(index,1,block.raw.slice(0,a)+closing,prefix+opening+block.raw.slice(b));
 return {source:lines.join('\n'),index:index+1,caret:0};
}
export function mergeEditorBlock(source:string,index:number){
 const lines=source.split('\n'),blocks=projectBlocks(source),b=blocks[index];if(!b)return {source,index,caret:0};
 if(b.prefix){lines[index]=b.content;return {source:lines.join('\n'),index,caret:0};}
 if(index===0)return {source,index,caret:0};
 const prev=blocks[index-1];if(prev.kind==='attachment'||prev.kind==='link'||prev.kind==='rule')return {source,index,caret:0};
 lines.splice(index-1,2,prev.raw+b.raw);return {source:lines.join('\n'),index:index-1,caret:prev.display.length};
}
export function formatEditorSelection(source:string,index:number,start:number,end:number,mark:'bold'|'italic'|'heading'|'task'){
 const lines=source.split('\n'),block=projectBlocks(source)[index];if(!block)return {source,index,caret:0};
 if(block.kind==='attachment'||block.kind==='link')return {source,index,caret:0};
 if(mark==='heading'||mark==='task'){
  const prefix=mark==='heading'?'# ':'- [ ] ';lines[index]=prefix+block.content;
  return {source:lines.join('\n'),index,caret:Math.min(end,block.display.length)};
 }
 const tag=mark==='bold'?'**':'*',a=sourceOffset(block,start,'left'),b=sourceOffset(block,end,'left');
 if(a===b){lines[index]=block.raw.slice(0,a)+tag+block.raw.slice(a);return {source:lines.join('\n'),index,caret:start+tag.length};}
 lines[index]=block.raw.slice(0,a)+tag+block.raw.slice(a,b)+tag+block.raw.slice(b);
 return {source:lines.join('\n'),index,caret:end};
}
export function clearFontSizes(source:string){return source.replace(/<tn-size n="(?:1[4-9]|[23][0-9]|40)">([^\n]*?)<\/tn-size>/g,'$1');}
export function setSelectionFontSize(source:string,index:number,start:number,end:number,size:number){
 const block=projectBlocks(source)[index];if(!block||start>=end||!['text','heading','task','bullet','ordered','quote'].includes(block.kind))return source;
 const n=Math.max(14,Math.min(40,Math.round(size))),lines=source.split('\n');
 const mark=(r:Run,value:string)=>{if(!value)return '';const tags=r.kind==='bold'?'**':r.kind==='italic'?'*':r.kind==='strike'?'~~':r.kind==='code'?'\x60':'';return tags+value+tags;};
 const wrap=(r:Run,value:string,f?:number)=>{const raw=mark(r,value);return !raw?'':f?'<tn-size n="'+f+'">'+raw+'</tn-size>':raw;};
 lines[index]=block.prefix+block.runs.map(r=>{const a=Math.max(0,Math.min(r.text.length,start-r.displayStart)),b=Math.max(0,Math.min(r.text.length,end-r.displayStart));if(a>=b||r.kind==='link')return block.content.slice(r.start,r.end);return wrap(r,r.text.slice(0,a),r.fontSize)+wrap(r,r.text.slice(a,b),n)+wrap(r,r.text.slice(b),r.fontSize);}).join('');
 return lines.join('\n');
}
