export type InlinePart={kind:'plain'|'bold'|'italic'|'code'|'strike'|'link';text:string;fontSize?:number};
export type MarkdownLine={index:number;kind:'text'|'heading'|'bullet'|'ordered'|'task'|'quote'|'code'|'rule';text:string;parts:InlinePart[];checked?:boolean;level?:number;marker?:string};
export function inlineMarkdown(text:string):InlinePart[]{
 const pattern=/(<tn-size n="(?:1[4-9]|[23][0-9]|40)">[^\n]*?<\/tn-size>|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|\x60[^\x60]+\x60|~~[^~]+~~|\[[^\]]+\]\([^)]+\))/g;
 return text.split(pattern).filter(Boolean).flatMap((t):InlinePart[]=>{if(t.startsWith('<tn-size ')){const n=Number(/n="(\d+)"/.exec(t)?.[1]);return inlineMarkdown(t.slice(t.indexOf('>')+1,-10)).map(p=>({...p,fontSize:n}));}return [t.startsWith('**')&&t.endsWith('**')||t.startsWith('__')&&t.endsWith('__')?{kind:'bold',text:t.slice(2,-2)}:t.startsWith('~~')&&t.endsWith('~~')?{kind:'strike',text:t.slice(2,-2)}:t.startsWith('\x60')&&t.endsWith('\x60')?{kind:'code',text:t.slice(1,-1)}:(t.startsWith('*')&&t.endsWith('*')||t.startsWith('_')&&t.endsWith('_'))?{kind:'italic',text:t.slice(1,-1)}:/^\[[^\]]+\]\([^)]+\)$/.test(t)?{kind:'link',text:t.slice(1,t.indexOf(']'))}:{kind:'plain',text:t}];});
}
export function parseMarkdownLines(source:string):MarkdownLine[]{
 let fence=false;
 return source.split('\n').flatMap((raw,index)=>{
  const line=raw.replace(/\r$/,'');
  if(/^\s*(?:\x60{3,}|~{3,})/.test(line)){fence=!fence;return [];}
  const make=(kind:MarkdownLine['kind'],text:string,extra:Partial<MarkdownLine>={}):MarkdownLine=>({index,kind,text,parts:kind==='code'?[{kind:'plain',text}]:inlineMarkdown(text),...extra});
  if(fence)return [make('code',line)];
  const task=/^\s*[-*+]\s+\[([ xX])\](?:\s+(.*))?$/.exec(line);
  if(task)return [make('task',task[2]??'',{checked:task[1]!==' '})];
  const heading=/^(#{1,6})(?:\s+(.*))?$/.exec(line);if(heading)return [make('heading',heading[2]??'',{level:heading[1].length})];
  if(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line))return [make('rule','')];
  const bullet=/^\s*[-*+]\s+(.*)$/.exec(line);if(bullet)return [make('bullet',bullet[1])];
  const ordered=/^\s*(\d+[.)])\s+(.*)$/.exec(line);if(ordered)return [make('ordered',ordered[2],{marker:ordered[1]})];
  const quote=/^\s*>\s?(.*)$/.exec(line);if(quote)return [make('quote',quote[1])];
  return [make('text',line)];
 });
}
export function toggleMarkdownTask(source:string,index:number){
 const lines=source.split('\n');if(parseMarkdownLines(source).find(l=>l.index===index)?.kind!=='task')return source;
 lines[index]=lines[index].replace(/^(\s*[-*+]\s+\[)([ xX])\]/,(_m,p,v)=>p+(v===' '?'x':' ')+']');return lines.join('\n');
}
export function editMarkdownTask(source:string,index:number,value:string){
 const lines=source.split('\n');if(parseMarkdownLines(source).find(l=>l.index===index)?.kind!=='task')return source;
 const prefix=/^(\s*[-*+]\s+\[[ xX]\])/.exec(lines[index])?.[1];if(!prefix)return source;
 lines[index]=prefix+' '+value.replace(/[\r\n]/g,' ');return lines.join('\n');
}
// Enter is a structural Markdown operation, not a keyboard dismissal.
// Preserve the text on either side of the caret and continue list prefixes.
export function insertMarkdownLine(source:string,index:number,caret:number){
 const lines=source.split('\n'),raw=lines[index]??'';
 const task=/^(\s*[-*+]\s+\[[ xX]\]\s?)(.*)$/.exec(raw);
 const list=/^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(raw);
 const prefix=task?.[1]??(list?list[1]+list[2]+' ':'');
 const content=task?.[2]??(list?list[3]:raw);
 if(prefix&&!content.trim()){lines[index]='';return {source:lines.join('\n'),index,caret:0};}
 const at=Math.max(0,Math.min(content.length,caret));
 const nextPrefix=task?prefix.replace(/\[[ xX]\]/,'[ ]').trimEnd()+' ':list?list[1]+(/^\d/.test(list[2])?String(Number.parseInt(list[2])+1)+list[2].slice(-1):list[2])+' ':'';
 lines.splice(index,1,prefix+content.slice(0,at),nextPrefix+content.slice(at));
 return {source:lines.join('\n'),index:index+1,caret:0};
}
