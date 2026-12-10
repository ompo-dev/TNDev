export type InlinePart={kind:'plain'|'bold'|'italic'|'code'|'strike'|'link';text:string};
export type MarkdownLine={index:number;kind:'text'|'heading'|'bullet'|'ordered'|'task'|'quote'|'code'|'rule';text:string;parts:InlinePart[];checked?:boolean;level?:number;marker?:string};
export function inlineMarkdown(text:string):InlinePart[]{
 const pattern=/(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|\x60[^\x60]+\x60|~~[^~]+~~|\[[^\]]+\]\([^)]+\))/g;
 return text.split(pattern).filter(Boolean).map(t=>t.startsWith('**')&&t.endsWith('**')||t.startsWith('__')&&t.endsWith('__')?{kind:'bold',text:t.slice(2,-2)}:t.startsWith('~~')&&t.endsWith('~~')?{kind:'strike',text:t.slice(2,-2)}:t.startsWith('\x60')&&t.endsWith('\x60')?{kind:'code',text:t.slice(1,-1)}:(t.startsWith('*')&&t.endsWith('*')||t.startsWith('_')&&t.endsWith('_'))?{kind:'italic',text:t.slice(1,-1)}:/^\[[^\]]+\]\([^)]+\)$/.test(t)?{kind:'link',text:t.slice(1,t.indexOf(']'))}:{kind:'plain',text:t});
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
