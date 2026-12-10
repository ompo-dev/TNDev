/**
 * Native Markdown block engine. Adaptation of Editor.js's public Blocks,
 * Caret and Tool concepts (Apache-2.0 upstream, see docs/EDITOR.md).
 * No DOM, HTML serialization, network, or persistence inside the engine.
 */
import {projectBlocks,editBlockDisplay,splitEditorBlock,mergeEditorBlock,formatEditorSelection,type EditorBlock} from '../../domains/editorBlocks.ts';
import {toggleMarkdownTask} from '../../domains/markdown.ts';
import {linkMarkdown} from '../../domains/editorMedia.ts';
export type BlockKind=EditorBlock['kind'];
export type BlockData={text?:string;level?:number;checked?:boolean;url?:string};
export type BlockTool={name:BlockKind;import:(data:BlockData)=>string;export:(block:EditorBlock)=>BlockData;validate:(data:BlockData)=>boolean};
const clean=(value:string|undefined)=>String(value??'').replace(/[\r\n]/g,' ');
const tool=(name:BlockKind,serialize:(data:BlockData)=>string):BlockTool=>({name,import:serialize,export:b=>({text:b.content,level:b.level,checked:b.checked}),validate:d=>d.text===undefined||typeof d.text==='string'});
export const tools:Readonly<Record<BlockKind,BlockTool>>={
 text:tool('text',d=>clean(d.text)),
 heading:tool('heading',d=>'#'.repeat(Math.max(1,Math.min(6,Math.trunc(d.level??1))))+' '+clean(d.text)),
 bullet:tool('bullet',d=>'- '+clean(d.text)),
 ordered:tool('ordered',d=>'1. '+clean(d.text)),
 task:tool('task',d=>'- ['+(d.checked?'x':' ')+'] '+clean(d.text)),
 quote:tool('quote',d=>'> '+clean(d.text)),
 code:tool('code',d=>'\x60\x60\x60\n'+String(d.text??'')+'\n\x60\x60\x60'),
 rule:tool('rule',()=> '---'),
 attachment:tool('attachment',()=>{throw Error('Use the file picker to insert an attachment');}),
 link:tool('link',d=>linkMarkdown(d.text??'',d.url??''))
};
export type EditorChange={source:string;index:number;caret:number};
export type EditorSelection={index:number;start:number;end:number};
export function createEditorCore(source:string,selection:EditorSelection={index:0,start:0,end:0}){
 const blocks=projectBlocks(source);
 const index=Math.max(0,Math.min(blocks.length-1,selection.index));
 const result=(lines:string[],at:number,caret=0):EditorChange=>({source:lines.join('\n'),index:at,caret});
 return {
  tools,
  save:()=>source,
  blocks:{
   getBlocksCount:()=>blocks.length,
   getBlockByIndex:(i:number)=>blocks[i],
   getCurrentBlockIndex:()=>index,
   clear:()=>result([''],0),
   insert:(kind:BlockKind,data:BlockData={},at=index+1)=>{
    const t=tools[kind];if(!t.validate(data))throw Error('Invalid block data');
    const lines=source.split('\n'),pos=Math.max(0,Math.min(lines.length,at));lines.splice(pos,0,t.import(data));return result(lines,pos);
   },
   convert:(kind:BlockKind,i=index,data?:BlockData)=>{
    const b=blocks[i];if(!b)throw Error('Unknown block');
    if(b.kind==='attachment'||b.kind==='link'||kind==='attachment'||kind==='link')return {source,index:i,caret:0};
    const t=tools[kind],d=data??tools[b.kind].export(b);if(!t.validate(d))throw Error('Invalid block data');
    const lines=source.split('\n');lines[i]=t.import(d);return result(lines,i);
   },
   delete:(i=index)=>{const lines=source.split('\n');if(!blocks[i])throw Error('Unknown block');lines.splice(i,1);return result(lines.length?lines:[''],Math.max(0,Math.min(i,lines.length-1)));},
   move:(to:number,from=index)=>{if(!blocks[from]||!blocks[to])throw Error('Unknown block');const lines=source.split('\n');const [b]=lines.splice(from,1);lines.splice(to,0,b);return result(lines,to);},
   update:(value:string,i=index)=>editBlockDisplay(source,i,value),
   split:()=>splitEditorBlock(source,index,selection.start,selection.end),
   merge:()=>mergeEditorBlock(source,index),
   toggleTask:()=>({source:toggleMarkdownTask(source,index),index,caret:selection.end})
  },
  caret:{
   setToBlock:(i:number,position:'start'|'end'='start')=>blocks[i]?{source,index:i,caret:position==='end'?blocks[i].display.length:0}:undefined,
   next:()=>blocks[index+1]?{source,index:index+1,caret:0}:undefined,
   previous:()=>blocks[index-1]?{source,index:index-1,caret:blocks[index-1].display.length}:undefined
  },
  inline:{format:(mark:'bold'|'italic'|'heading'|'task')=>formatEditorSelection(source,index,selection.start,selection.end,mark)}
 };
}
