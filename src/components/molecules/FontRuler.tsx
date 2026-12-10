import {useRef,useMemo} from 'react';
import {View,Text} from 'react-native';
import {Gesture,GestureDetector} from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import {GlassSurface} from '@/components/atoms/GlassSurface';
import {useColors} from '@/hooks/use-colors';
export function FontRuler({value,onChange,onDismiss}:{value:number;onChange:(size:number)=>void;onDismiss:()=>void}){
 const c=useColors(),start=useRef(value),last=useRef(value),callbacks=useRef({value,onChange,onDismiss});callbacks.current={value,onChange,onDismiss};
 const gesture=useMemo(()=>Gesture.Pan().runOnJS(true).onStart(()=>{start.current=callbacks.current.value;last.current=start.current;}).onUpdate(e=>{const n=Math.max(14,Math.min(40,start.current-Math.round(e.translationY/11)));if(n!==last.current){last.current=n;callbacks.current.onChange(n);void Haptics.selectionAsync().catch(()=>{});}}),[]);
 return <GestureDetector gesture={gesture}><View accessible accessibilityRole="adjustable" accessibilityLabel="Font size" accessibilityValue={{min:14,max:40,now:value}} accessibilityActions={[{name:'increment'},{name:'decrement'},{name:'dismiss'}]} onAccessibilityAction={e=>{const a=e.nativeEvent.actionName;if(a==='dismiss')onDismiss();else onChange(Math.max(14,Math.min(40,value+(a==='increment'?1:-1))));}}><GlassSurface style={{width:72,height:166,borderRadius:28,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:10}}><Text style={{color:c.text,fontWeight:'600',fontSize:13}}>{value}</Text><View style={{gap:9,alignItems:'flex-end'}}>{Array.from({length:13},(_,i)=><View key={i} style={{height:i===6?2.5:1,width:i===6?20:i%2===0?17:11,backgroundColor:i===6?c.accent:c.textTertiary,opacity:i===6?1:.55}}/>)}</View></GlassSurface></View></GestureDetector>;
}
