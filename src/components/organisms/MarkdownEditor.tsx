import {useEffect,useImperativeHandle,useMemo,useRef,useState,type Ref} from 'react';
import {Platform,Text,TextInput,View,Keyboard,Linking,Alert,type TextStyle} from 'react-native';
import {useColors} from '@/hooks/use-colors';
import {LoggedPressable} from '@/components/atoms/Logged';
import {AppIcon} from '@/components/atoms/AppIcon';
import {type InlinePart} from '@/domains/markdown';
import {projectBlocks,setSelectionFontSize,type EditorBlock} from '@/domains/editorBlocks';
import {AttachmentView} from '@/components/molecules/AttachmentView';
import {Gesture,GestureDetector} from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import {IconAction} from '@/components/molecules/Controls';
import {safeWebUrl} from '@/domains/editorMedia';
import type {Attachment} from '@/domains/notes';
import {createEditorCore,type BlockKind,type BlockData} from '@/lib/editor/core';

type Result={source:string;index:number;caret:number};
type Selection={start:number;end:number};
export type MarkdownEditorHandle={focus:()=>void;format:(mark:'bold'|'italic'|'heading'|'task')=>void;done:()=>void;convert:(kind:BlockKind)=>void;insert:(kind:BlockKind,data?:BlockData)=>void;currentIndex:()=>number;selectedRange:()=>{index:number;start:number;end:number}|null;resizeSelection:(range:{index:number;start:number;end:number},size:number)=>void;move:(direction:number)=>void;remove:()=>void};
export function MarkdownEditor({text,onChange,fontSize=18,disabled=false,autoFocus=false,attachments=[],protectedNote=false,selectionEpoch=0,onDragState,onTextSelection,ref}:{text:string;onChange:(text:string)=>void;fontSize?:number;disabled?:boolean;autoFocus?:boolean;attachments?:Attachment[];protectedNote?:boolean;selectionEpoch?:number;onDragState?:(dragging:boolean)=>void;onTextSelection?:(range:{index:number;start:number;end:number}|null)=>void;ref?:Ref<MarkdownEditorHandle>}){
 const c=useColors(),blocks=useMemo(()=>projectBlocks(text),[text]);
 const latest=useRef(text);latest.current=text;
 const inputs=useRef(new Map<number,TextInput>()),selections=useRef(new Map<number,Selection>());
 const [selectedAttachment,setSelectedAttachment]=useState<string|null>(null);useEffect(()=>{setSelectedAttachment(null);},[selectionEpoch]);
 const blockLayouts=useRef(new Map<number,{y:number;height:number}>());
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
  selectedRange:()=>{const index=last.current,s=selections.current.get(index);return active===index&&s&&s.end>s.start?{index,...s}:null;},
  resizeSelection:(r,size)=>{const source=setSelectionFontSize(latest.current,r.index,r.start,r.end,size);if(source!==latest.current){commit({source,index:r.index,caret:r.end},false);}},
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
   return <View key={'asset-'+index+'-'+block.attachmentId} onLayout={e=>blockLayouts.current.set(index,e.nativeEvent.layout)} testID={'attachment-block-'+index}><AttachmentGesture menu={selectedAttachment===block.attachmentId} onMenu={v=>setSelectedAttachment(v?block.attachmentId??null:null)} onTouch={()=>setSelectedAttachment(v=>v===block.attachmentId?v:null)} disabled={disabled} onDragState={onDragState} onSelect={selected} onDrop={dy=>{const origin=blockLayouts.current.get(index);if(!origin)return;const center=origin.y+origin.height/2+dy;let target=index,distance=Infinity;for(const [i,rect] of blockLayouts.current){if(i>=blocks.length)continue;const delta=Math.abs(rect.y+rect.height/2-center);if(delta<distance){distance=delta;target=i;}}if(target!==index)commit(core(index).blocks.move(target),false);}} onRemove={()=>commit(core(index).blocks.delete(),false)}>{remove=>item?<AttachmentView item={item} allowExport={!protectedNote} onRemove={remove}/>:<Text style={{color:c.textTertiary}}>Attachment unavailable</Text>}</AttachmentGesture></View>;
  }
  if(block.kind==='link')return <View key={'link-'+index} onLayout={e=>blockLayouts.current.set(index,e.nativeEvent.layout)} testID={'link-block-'+index} style={{flexDirection:'row',alignItems:'center',gap:8}}><LoggedPressable diagnosticLabel="open link" accessibilityRole="link" accessibilityLabel="Open link" disabled={disabled} style={{flex:1,gap:4}} onPress={()=>{const url=safeWebUrl(block.url??'');if(url)void Linking.openURL(url).catch(()=>Alert.alert('TNDev','Unable to open link'));}}><Text style={{color:c.accent,fontSize,textDecorationLine:'underline'}}>{block.display}</Text><Text numberOfLines={1} style={{color:c.textTertiary,fontSize:13}}>{block.url}</Text></LoggedPressable><IconAction icon="plus" label="Add paragraph after link" disabled={disabled} onPress={()=>commit(core(index).blocks.insert('text'))}/><IconAction icon="trash" label="Remove link" disabled={disabled} onPress={()=>commit(core(index).blocks.delete())}/></View>;
  const task=block.kind==='task',heading=block.kind==='heading',size=heading?fontSize+Math.max(1,5-(block.level??1))*2:fontSize;
  const style:TextStyle={color:c.text,fontSize:size,lineHeight:size*1.48,fontWeight:heading?'700':'400',fontFamily:block.kind==='code'?'monospace':undefined,textDecorationLine:task&&block.checked?'line-through':'none'};
  const inline=block.runs.map((r,i)=><Text key={i} style={[runStyle(r.kind),r.fontSize?{fontSize:r.fontSize}:undefined]}>{r.text}</Text>);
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
   onFocus:()=>{last.current=index;setActive(index);onTextSelection?.(null);},
   onBlur:()=>{setActive(v=>v===index?null:v);setForced(v=>v?.index===index?null:v);},
   onSelectionChange:(e:any)=>{const s=e.nativeEvent.selection;selections.current.set(index,s);onTextSelection?.(s.end>s.start?{index,...s}:null);setForced(v=>v?.index===index?null:v);},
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
  return <View key={index} onLayout={e=>blockLayouts.current.set(index,e.nativeEvent.layout)} style={{flexDirection:'row',alignItems:'flex-start',gap:9,...(block.kind==='quote'?{borderLeftWidth:3,borderLeftColor:c.border,paddingLeft:10}:{}),...(block.kind==='code'?{backgroundColor:c.surfaceMuted,paddingHorizontal:5,borderRadius:6}:{})}}>
   {task?<LoggedPressable diagnosticLabel="toggle note task" accessibilityRole="checkbox" accessibilityLabel={block.display||'Empty task'} accessibilityState={{checked:block.checked,disabled}} aria-checked={block.checked} disabled={disabled} hitSlop={8} onPress={()=>{commit(core(index).blocks.toggleTask(),false);}} style={{height:size*1.48,justifyContent:'center'}}><AppIcon name={block.checked?'check':'circleDot'} size={20} color={c.accent}/></LoggedPressable>:block.kind==='bullet'||block.kind==='ordered'?<Text style={style}>{block.kind==='bullet'?'•':block.marker}</Text>:null}
   {showInput?<View style={{flex:1,minWidth:0}}>
    {native?<TextInput {...inputProps} ref={r=>{if(r)inputs.current.set(index,r);else inputs.current.delete(index);}}>{inline.length?<Text>{inline}</Text>:undefined}</TextInput>:<TextInput {...inputProps} value={block.display} ref={r=>{if(r)inputs.current.set(index,r);else inputs.current.delete(index);}}/>}
   </View>:<LoggedPressable diagnosticLabel="edit markdown block" accessibilityRole="button" accessibilityLabel={'Edit block '+(index+1)} disabled={disabled} onPress={()=>{if(block.kind==='rule'){commit(core(index).blocks.insert('text'));}else focus(index,block.display.length);}} style={{flex:1,minWidth:0}}>{preview}</LoggedPressable>}
  </View>;
 };
 return <View style={{gap:7,minHeight:112}}>{blocks.map(render)}</View>;
}
function AttachmentGesture({children,menu,onMenu,onTouch,disabled,onDragState,onSelect,onDrop,onRemove}:{children:(remove?:()=>void)=>React.ReactNode;menu:boolean;onMenu:(v:boolean)=>void;onTouch:()=>void;disabled:boolean;onDragState?:(v:boolean)=>void;onSelect:()=>void;onDrop:(dy:number)=>void;onRemove:()=>void}){
 const [dy,setDy]=useState(0),[dragging,setDragging]=useState(false);
 const cb=useRef({onDragState,onSelect,onDrop,onRemove,onMenu});cb.current={onDragState,onSelect,onDrop,onRemove,onMenu};
 const moved=useRef(false),active=useRef(false);
 const gesture=useMemo(()=>{
  const pan=Gesture.Pan().enabled(!disabled).activateAfterLongPress(320).shouldCancelWhenOutside(false).runOnJS(true)
   .onStart(()=>{active.current=true;moved.current=false;cb.current.onMenu(false);setDragging(true);cb.current.onSelect();cb.current.onDragState?.(true);void Haptics.selectionAsync().catch(()=>{});})
   .onUpdate(e=>{if(Math.abs(e.translationY)>8)moved.current=true;setDy(e.translationY);})
   .onEnd(e=>{if(moved.current)cb.current.onDrop(e.translationY);else cb.current.onMenu(true);})
   .onFinalize(()=>{active.current=false;setDy(0);setDragging(false);cb.current.onDragState?.(false);});
  const hold=Gesture.LongPress().enabled(!disabled).minDuration(320).maxDistance(8).runOnJS(true).onEnd((_e,ok)=>{if(ok&&!moved.current){cb.current.onSelect();cb.current.onMenu(true);}});
  return Gesture.Simultaneous(pan,hold);
 },[disabled]);
 return <View style={{zIndex:dragging?100:0,elevation:dragging?8:0}}><GestureDetector gesture={gesture}><View collapsable={false} onTouchStart={e=>{e.stopPropagation();onTouch();}} accessibilityActions={[{name:'delete',label:'Remove attachment'}]} onAccessibilityAction={e=>{if(e.nativeEvent.actionName==='delete'&&!disabled)cb.current.onMenu(true);}} style={{transform:[{translateY:dy}],opacity:dragging?.88:1}}>{children(menu&&!dragging?()=>{cb.current.onMenu(false);cb.current.onRemove();}:undefined)}</View></GestureDetector></View>;
}
