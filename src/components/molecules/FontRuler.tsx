import {useRef,useEffect} from 'react';
import {View,Text,ScrollView,Platform} from 'react-native';
import * as Haptics from 'expo-haptics';
import {GlassSurface} from '@/components/atoms/GlassSurface';
import {useColors} from '@/hooks/use-colors';
const MIN=14,MAX=40,STEP=12,HEIGHT=166,PAD=(HEIGHT-STEP)/2;
export function FontRuler({value,onChange,onDismiss}:{value:number;onChange:(size:number)=>void;onDismiss:()=>void}){
 const c=useColors(),scroll=useRef<ScrollView>(null),last=useRef(value),interacting=useRef(false);
 useEffect(()=>{if(!interacting.current){last.current=value;scroll.current?.scrollTo({y:(value-MIN)*STEP,animated:false});}},[value]);
 return <GlassSurface style={{width:72,height:HEIGHT,borderRadius:28,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingLeft:10,overflow:'hidden'}}>
 <Text style={{color:c.text,fontWeight:'600',fontSize:13}}>{value}</Text>
 <View style={{width:40,height:HEIGHT}} accessible accessibilityRole="adjustable" accessibilityLabel="Font size" accessibilityValue={{min:MIN,max:MAX,now:value}} accessibilityActions={[{name:'increment'},{name:'decrement'},{name:'dismiss'}]} onAccessibilityAction={e=>{const a=e.nativeEvent.actionName;if(a==='dismiss')onDismiss();else onChange(Math.max(MIN,Math.min(MAX,value+(a==='increment'?1:-1))));}}>
 <ScrollView ref={scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={{paddingVertical:PAD}} snapToInterval={STEP} decelerationRate="fast" contentOffset={{x:0,y:(value-MIN)*STEP}} onScrollBeginDrag={()=>{interacting.current=true;}} onMomentumScrollBegin={()=>{interacting.current=true;}} onMomentumScrollEnd={()=>{interacting.current=false;}} onScrollEndDrag={e=>{const n=Math.max(MIN,Math.min(MAX,MIN+Math.round(e.nativeEvent.contentOffset.y/STEP)));if(last.current!==n){last.current=n;onChange(n);}interacting.current=false;}} scrollEventThrottle={16} onScroll={e=>{const n=Math.max(MIN,Math.min(MAX,MIN+Math.round(e.nativeEvent.contentOffset.y/STEP)));if(interacting.current&&last.current!==n){last.current=n;onChange(n);if(Platform.OS!=='web')void Haptics.selectionAsync().catch(()=>{});}}}>
 {Array.from({length:MAX-MIN+1},(_,i)=><View key={i} style={{height:STEP,alignItems:'flex-end',justifyContent:'center',paddingRight:7}}><View style={{height:1,width:7+i*.75,backgroundColor:c.textTertiary,opacity:.65}}/></View>)}
 </ScrollView><View pointerEvents="none" style={{position:'absolute',top:HEIGHT/2-1,right:7,width:23,height:2.5,backgroundColor:c.accent,borderRadius:2}}/>
 </View></GlassSurface>;
}
