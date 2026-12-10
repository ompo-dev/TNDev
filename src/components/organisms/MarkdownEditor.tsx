import {useEffect,useImperativeHandle,useMemo,useRef,useState,type Ref} from 'react';
import {Platform,Text,TextInput,View,Keyboard,Linking,Alert,type TextStyle} from 'react-native';
import {useColors} from '@/hooks/use-colors';
import {LoggedPressable} from '@/components/atoms/Logged';
import {AppIcon} from '@/components/atoms/AppIcon';
import {type InlinePart} from '@/domains/markdown';
import {projectBlocks,type EditorBlock} from '@/domains/editorBlocks';
import {AttachmentView} from '@/components/molecules/AttachmentView';
import {IconAction} from '@/components/molecules/Controls';
import {safeWebUrl} from '@/domains/editorMedia';
import type {Attachment} from '@/domains/notes';
import {createEditorCore,type BlockKind,type BlockData} from '@/lib/editor/core';

type Result={source:string;index:number;caret:number};
type Selection={start:number;end:number};
export type MarkdownEditorHandle={focus:()=>void;format:(mark:'bold'|'italic'|'heading'|'task')=>void;done:()=>void;convert:(kind:BlockKind)=>void;insert:(kind:BlockKind,data?:BlockData)=>void;currentIndex:()=>number;move:(direction:number)=>void;remove:()=>void};
export function MarkdownEditor({text,onChange,fontSize=18,disabled=false,autoFocus=false,attachments=[],protectedNote=false,ref}:{text:string;onChange:(text:string)=>void;fontSize?:number;disabled?:boolean;autoFocus?:boolean;attachments?:Attachment[];protectedNote?:boolean;ref?:Ref<MarkdownEditorHandle>}){
 const c=useColors(),blocks=useMemo(()=>projectBlocks(text),[text]);
 const latest=useRef(text);latest.current=text;
 const inputs=useRef(new Map<number,TextInput>()),selections=useRef(new Map<number,Selection>());
 const last=useRef(0),[active,setActive]=useState<number|null>(null);
 const [request,setRequest]=useState<{index:number;caret:number;seq:number}|null>(null);
 const [forced,setForced]=useState<{index:number;start:number;end:number}|null>(null);
 const focus=(index:number,caret:number)=>{if(disabled)return;last.current=index;setActive(index);setRequest(r=>({index,caret,seq:(r?.seq??0)+1}));};
 const commit=(result:Result,move=true)=>{if(disabled)return;latest.current=result.source;onChange(result.source);if(move)focus(result.index,result.caret);};
 useEffect(()=>{if(autoFocus&&!disabled)focus(0,projectBlocks(latest.current)[0]?.display.length??0);},[]);
 useEffect(()=>{if(!request||disabled)return;const frame=requestAnimationFrame(()=>{
  const input=inputs.current.get(request.index);if(!input)return;
  input.focus();selections.current.set(request.index,{start:request.caret,end:request.caret});
  setForced({index:request.index,start:request.caret,end:request.caret});
 });return()=>cancelAnimationFrame(frame);},[request,disabled]);
 const core=(index=last.current)=>{const b=projectBlocks(latest.current)[index],s=selections.current.get(index)??{start:b?.display.length??0,end:b?.display.length??0};return createEditorCore(latest.current,{index,...s});};
 function enter(index:number,actual?:Selection){const b=projectBlocks(latest.current)[index];if(!b)return;const s=actual??selections.current.get(index)??{start:b.display.length,end:b.display.length};commit(createEditorCore(latest.current,{index,...s}).blocks.split());}
 useImperativeHandle(ref,()=>({
  focus:()=>{const index=Math.min(last.current,projectBlocks(latest.current).length-1);focus(index,projectBlocks(latest.current)[index].display.length);},
  done:()=>{inputs.current.get(last.current)?.blur();Keyboard.dismiss();setActive(null);setForced(null);},
  convert:kind=>commit(core().blocks.convert(kind)),
  insert:(kind,data)=>commit(core().blocks.insert(kind,data)),
  currentIndex:()=>Math.min(last.current,projectBlocks(latest.current).length-1),
  move:direction=>{const api=core(),i=api.blocks.getCurrentBlockIndex(),to=i+direction;if(to>=0&&to<api.blocks.getBlocksCount())commit(api.blocks.move(to));},
  remove:()=>commit(core().blocks.delete()),
  format:mark=>{
   const b=projectBlocks(latest.current),index=Math.min(last.current,b.length-1),s=selections.current.get(index)??{start:b[index].display.length,end:b[index].display.length};
   if(mark==='task'&&b[index].display.trim()&&b[index].kind!=='task'){
    commit(core(index).blocks.insert('task'));
   }else commit(createEditorCore(latest.current,{index,...s}).inline.format(mark));
  }
 }));
 const runStyle=(kind:InlinePart['kind']):TextStyle=>kind==='bold'?{fontWeight:'700'}:kind==='italic'?{fontStyle:'italic'}:kind==='code'?{fontFamily:'monospace',backgroundColor:c.backgroundElement}:kind==='strike'?{textDecorationLine:'line-through'}:kind==='link'?{color:c.accent,textDecorationLine:'underline'}:{};
 const render=(block:EditorBlock)=>{
  const index=block.index;
  const selected=()=>{last.current=index;setActive(index);};
  if(block.kind==='attachment'){
   const item=attachments.find(a=>a.id===block.attachmentId);
   return <View key={'asset-'+index+'-'+block.attachmentId} testID={'attachment-block-'+index} style={{gap:4}}>{item?<AttachmentView item={item} allowExport={!protectedNote}/>:<Text style={{color:c.textTertiary}}>Attachment unavailable</Text>}<View style={{flexDirection:'row',justifyContent:'flex-end'}}><IconAction icon="chevronUp" label="Move attachment up" disabled={disabled||index===0} onPress={()=>{selected();commit(core(index).blocks.move(index-1));}}/><IconAction icon="chevronDown" label="Move attachment down" disabled={disabled||index===blocks.length-1} onPress={()=>{selected();commit(core(index).blocks.move(index+1));}}/><IconAction icon="plus" label="Add paragraph after attachment" disabled={disabled} onPress={()=>commit(core(index).blocks.insert('text'))}/><IconAction icon="trash" label="Remove attachment" disabled={disabled} onPress={()=>commit(core(index).blocks.delete())}/></View></View>;
  }
  if(block.kind==='link')return <View key={'link-'+index} testID={'link-block-'+index} style={{flexDirection:'row',alignItems:'center',gap:8}}><LoggedPressable diagnosticLabel="open link" accessibilityRole="link" accessibilityLabel="Open link" disabled={disabled} style={{flex:1,gap:4}} onPress={()=>{const url=safeWebUrl(block.url??'');if(url)void Linking.openURL(url).catch(()=>Alert.alert('TNDev','Unable to open link'));}}><Text style={{color:c.accent,fontSize,textDecorationLine:'underline'}}>{block.display}</Text><Text numberOfLines={1} style={{color:c.textTertiary,fontSize:13}}>{block.url}</Text></LoggedPressable><IconAction icon="plus" label="Add paragraph after link" disabled={disabled} onPress={()=>commit(core(index).blocks.insert('text'))}/><IconAction icon="trash" label="Remove link" disabled={disabled} onPress={()=>commit(core(index).blocks.delete())}/></View>;
  const task=block.kind==='task',heading=block.kind==='heading',size=heading?fontSize+Math.max(1,5-(block.level??1))*2:fontSize;
  const style:TextStyle={color:c.text,fontSize:size,lineHeight:size*1.48,fontWeight:heading?'700':'400',fontFamily:block.kind==='code'?'monospace':undefined,textDecorationLine:task&&block.checked?'line-through':'none'};
  const inline=block.runs.map((r,i)=><Text key={i} style={runStyle(r.kind)}>{r.text}</Text>);
  const preview=block.kind==='rule'?<View style={{height:1,backgroundColor:c.border,marginVertical:12}}/>:<Text style={style}>{inline.length?inline:<Text style={{color:c.textTertiary}}>{task?'Add task':blocks.length===1?'Something to come back to...':' '}</Text>}</Text>;
  // Keep one actual native input per block; on native, RN Fabric builds an
  // attributed string from the Text children. Never combine value and children.
  // Web uses the plain projected text while that block is focused.
  const native=Platform.OS!=='web',isActive=active===index,showInput=block.kind!=='rule'&&(native||isActive||task);
  const selection=forced?.index===index?{start:forced.start,end:forced.end}:undefined;
  const inputProps={
   accessibilityLabel:task?'Task text':'Markdown block '+(index+1),editable:!disabled,multiline:true,scrollEnabled:false,submitBehavior:'submit' as const,returnKeyType:'default' as const,
   placeholder:task?'Add task':blocks.length===1?'Something to come back to...':undefined,placeholderTextColor:c.textTertiary,
   style:[style,{flex:1,padding:0,margin:0,minHeight:size*1.48,textAlignVertical:'top' as const,includeFontPadding:false}],
   selection,
   onFocus:()=>{last.current=index;setActive(index);},
   onBlur:()=>{setActive(v=>v===index?null:v);setForced(v=>v?.index===index?null:v);},
   onSelectionChange:(e:any)=>{const s=e.nativeEvent.selection;selections.current.set(index,s);setForced(v=>v?.index===index?null:v);},
   onChangeText:(value:string)=>{
    if(disabled)return;
    const old=projectBlocks(latest.current)[index];if(!old||value===old.display)return;
    // Some platform keyboards insert a newline instead of firing submit.
    if(value===old.display+'\n'){enter(index);return;}
    const result=core(index).blocks.update(value);
    selections.current.set(result.index,{start:result.caret,end:result.caret});
    setForced(v=>v?.index===index?{index:result.index,start:result.caret,end:result.caret}:v);
    const projected=projectBlocks(result.source)[result.index];
    const transformed=projected?.display!==value||result.index!==index;
    if(projected?.kind==='link'){commit(result,false);Keyboard.dismiss();setActive(null);last.current=result.index;}else commit(result,transformed);
   },
   onSubmitEditing:()=>enter(index),
   onKeyPress:(e:any)=>{
    // RN Web uses browser keydown rather than native submitBehavior.
    if(Platform.OS==='web'&&e.nativeEvent.key==='Enter'&&!e.nativeEvent.isComposing&&!e.nativeEvent.shiftKey){e.preventDefault();const target=e.target;enter(index,typeof target?.selectionStart==='number'?{start:target.selectionStart,end:target.selectionEnd}:undefined);return;}
    if(e.nativeEvent.key==='Backspace'&&!block.display.length){if(Platform.OS==='web')e.preventDefault();commit(core(index).blocks.merge());}
   },
  };
  return <View key={index} style={{flexDirection:'row',alignItems:'flex-start',gap:9,...(block.kind==='quote'?{borderLeftWidth:3,borderLeftColor:c.border,paddingLeft:10}:{}),...(block.kind==='code'?{backgroundColor:c.surfaceMuted,paddingHorizontal:5,borderRadius:6}:{})}}>
   {task?<LoggedPressable diagnosticLabel="toggle note task" accessibilityRole="checkbox" accessibilityLabel={block.display||'Empty task'} accessibilityState={{checked:block.checked,disabled}} aria-checked={block.checked} disabled={disabled} hitSlop={8} onPress={()=>{commit(core(index).blocks.toggleTask(),false);}} style={{height:size*1.48,justifyContent:'center'}}><AppIcon name={block.checked?'check':'circleDot'} size={20} color={c.accent}/></LoggedPressable>:block.kind==='bullet'||block.kind==='ordered'?<Text style={style}>{block.kind==='bullet'?'•':block.marker}</Text>:null}
   {showInput?<View style={{flex:1,minWidth:0}}>
    {native?<TextInput {...inputProps} ref={r=>{if(r)inputs.current.set(index,r);else inputs.current.delete(index);}}>{inline.length?<Text>{inline}</Text>:undefined}</TextInput>:<TextInput {...inputProps} value={block.display} ref={r=>{if(r)inputs.current.set(index,r);else inputs.current.delete(index);}}/>}
   </View>:<LoggedPressable diagnosticLabel="edit markdown block" accessibilityRole="button" accessibilityLabel={'Edit block '+(index+1)} disabled={disabled} onPress={()=>{if(block.kind==='rule'){commit(core(index).blocks.insert('text'));}else focus(index,block.display.length);}} style={{flex:1,minWidth:0}}>{preview}</LoggedPressable>}
  </View>;
 };
 return <View style={{gap:7,minHeight:112}}>{blocks.map(render)}</View>;
}
