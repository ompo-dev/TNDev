import {useEffect,useRef} from 'react';
import {Text,TextInput,View} from 'react-native';
import {useColors} from '@/hooks/use-colors';
import {LoggedPressable} from '@/components/atoms/Logged';
import {AppIcon} from '@/components/atoms/AppIcon';
import {parseMarkdownLines,type MarkdownLine} from '@/domains/markdown';

export function Markdown({text,fontSize=18,onToggle,onEdit,onEditTask,onTaskEnter,focusTask,compact=false}:{text:string;fontSize?:number;onToggle?:(line:number)=>void;onEdit?:()=>void;onEditTask?:(line:number,value:string)=>void;onTaskEnter?:(line:number,caret:number)=>void;focusTask?:{index:number;sequence:number}|null;compact?:boolean}){
 const c=useColors();const lines=parseMarkdownLines(text);const refs=useRef(new Map<number,TextInput>());const carets=useRef(new Map<number,number>());
 useEffect(()=>{if(focusTask){const frame=requestAnimationFrame(()=>refs.current.get(focusTask.index)?.focus());return()=>cancelAnimationFrame(frame);}},[focusTask]);
 const render=(line:MarkdownLine)=>{
  const task=line.kind==='task';
  const value=<Text style={{flexShrink:1,color:c.text,fontSize:line.kind==='heading'?fontSize+Math.max(1,5-(line.level??1))*2:fontSize,lineHeight:fontSize*1.48,fontWeight:line.kind==='heading'?'700':'400',fontFamily:line.kind==='code'?'monospace':undefined,textDecorationLine:task&&line.checked?'line-through':'none'}}>
   {line.kind==='bullet'?'• ':line.kind==='ordered'?line.marker+' ':''}
   {line.parts.map((p,j)=><Text key={j} style={[p.kind==='bold'?{fontWeight:'700'}:p.kind==='italic'?{fontStyle:'italic'}:p.kind==='code'?{fontFamily:'monospace',backgroundColor:c.backgroundElement}:p.kind==='strike'?{textDecorationLine:'line-through'}:p.kind==='link'?{color:c.accent,textDecorationLine:'underline'}:undefined,p.fontSize?{fontSize:p.fontSize}:undefined]}>{p.text}</Text>)}
   {task&&!line.text?<Text style={{color:c.textTertiary}}> {compact?'':'Add task'}</Text>:null}
  </Text>;
  const body=onEdit?<LoggedPressable accessibilityRole="button" accessibilityLabel={task?'Edit task':'Edit note text'} onPress={onEdit} style={{flex:1}}>{value}</LoggedPressable>:value;
  if(task)return <View key={line.index} style={{flexDirection:'row',alignItems:'flex-start',gap:9}}>
   {onToggle?<LoggedPressable diagnosticLabel="toggle note task" accessibilityRole="checkbox" accessibilityLabel={line.text||'Empty task'} accessibilityState={{checked:line.checked}} aria-checked={line.checked} onPress={()=>onToggle(line.index)} hitSlop={8}><AppIcon name={line.checked?'check':'circleDot'} color={c.accent} size={20}/></LoggedPressable>:<AppIcon name={line.checked?'check':'circleDot'} color={c.accent} size={20}/>}
   {onEditTask?<TextInput ref={r=>{if(r)refs.current.set(line.index,r);else refs.current.delete(line.index);}} accessibilityLabel="Task text" returnKeyType="default" submitBehavior="submit" onSelectionChange={e=>carets.current.set(line.index,e.nativeEvent.selection.start)} onSubmitEditing={()=>onTaskEnter?.(line.index,carets.current.get(line.index)??line.text.length)} value={line.text} onChangeText={v=>onEditTask(line.index,v)} placeholder="Add task" placeholderTextColor={c.textTertiary} style={{flex:1,padding:0,margin:0,includeFontPadding:false,textAlignVertical:'top',color:c.text,fontSize,lineHeight:fontSize*1.48,textDecorationLine:line.checked?'line-through':'none'}}/>:body}</View>;
  if(line.kind==='rule')return <View key={line.index} style={{height:1,backgroundColor:c.border,marginVertical:6}}/>;
  return <View key={line.index} style={line.kind==='quote'?{borderLeftWidth:3,borderLeftColor:c.border,paddingLeft:10}:line.kind==='code'?{backgroundColor:c.surfaceMuted,padding:5,borderRadius:6}:undefined}>{body}</View>;
 };
 if(!text.trim()&&onEdit)return <LoggedPressable accessibilityRole="button" accessibilityLabel="Edit note text" onPress={onEdit}><Text style={{fontSize,color:c.textTertiary}}>Something to come back to...</Text></LoggedPressable>;
 return <View style={{gap:compact?3:7}}>{(compact?lines.slice(0,5):lines).map(render)}</View>;
}
