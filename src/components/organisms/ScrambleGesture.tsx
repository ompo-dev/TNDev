import {useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,PanResponder,StyleSheet} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useColors} from '@/hooks/use-colors';
import {PillAction,GlassGroup,IconAction} from '@/components/molecules/Controls';
import {pushLetters,stepLetters,captureScramble,type Particle} from '@/domains/letterPhysics';
import type {ScramblePoint} from '@/domains/notes';

export function ScrambleGesture({text,fontSize,busy,onConfirm,onCancel}:{text:string;fontSize:number;busy:boolean;onConfirm:(layout:ScramblePoint[])=>void;onCancel:()=>void}){
 const c=useColors(),insets=useSafeAreaInsets(),reduced=useReducedMotion();
 const [size,setSize]=useState({width:0,height:0});
 const letters=useMemo(()=>{if(!size.width||!size.height)return [];let row=0,col=0;const max=Math.max(8,Math.floor(size.width/(fontSize*.62)));return Array.from(text).slice(0,240).flatMap(letter=>{if(letter==='\n'){row++;col=0;return [];}const x=col*fontSize*.62,y=row*fontSize*1.46;if(++col>=max){row++;col=0;}return [{letter,x:Math.min(x,Math.max(0,size.width-fontSize)),y:Math.min(y,Math.max(0,size.height-fontSize)),vx:0,vy:0,angle:0,spin:0}];});},[text,fontSize,size]);
 const particles=useRef<Particle[]>(letters),[frame,setFrame]=useState<Particle[]>(letters);
 const [moved,setMoved]=useState(false);const movedRef=useRef(false),active=useRef(false),origin=useRef({x:0,y:0}),last=useRef({x:0,y:0}),raf=useRef<number|null>(null);
 useEffect(()=>{if(raf.current!==null)cancelAnimationFrame(raf.current);raf.current=null;active.current=false;particles.current=letters;setFrame(letters);movedRef.current=false;setMoved(false);return()=>{if(raf.current!==null)cancelAnimationFrame(raf.current);raf.current=null;};},[letters]);
 const responder=useMemo(()=>{
  const width=Math.max(0,size.width-fontSize),height=Math.max(0,size.height-fontSize);
  const tick=()=>{particles.current=stepLetters(particles.current,width,height);setFrame(particles.current);if(active.current||particles.current.some(p=>Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.spin)>.1)){raf.current=requestAnimationFrame(tick);}else raf.current=null;};
  const end=()=>{active.current=false;};
  return PanResponder.create({
   onStartShouldSetPanResponder:()=>!busy,onMoveShouldSetPanResponder:()=>!busy,
   onPanResponderGrant:e=>{active.current=true;const {pageX,pageY,locationX,locationY}=e.nativeEvent;origin.current={x:pageX-locationX,y:pageY-locationY};last.current={x:locationX,y:locationY};},
   onPanResponderMove:e=>{if(!active.current||busy)return;const x=e.nativeEvent.pageX-origin.current.x,y=e.nativeEvent.pageY-origin.current.y,dx=x-last.current.x,dy=y-last.current.y;last.current={x,y};if(Math.hypot(dx,dy)<.5)return;const before=particles.current;const after=pushLetters(before,x,y,dx,dy);if(!after.some((p,i)=>p!==before[i]))return;particles.current=after;if(!movedRef.current){movedRef.current=true;setMoved(true);}if(reduced){particles.current=stepLetters(particles.current,width,height);setFrame(particles.current);}else if(raf.current===null)raf.current=requestAnimationFrame(tick);},
   onPanResponderRelease:end,onPanResponderTerminate:end,onPanResponderTerminationRequest:()=>false
  });
 },[size,fontSize,busy,reduced]);
 return <View style={{flex:1,paddingHorizontal:20,paddingTop:12,paddingBottom:Math.max(16,insets.bottom),gap:12}}>
  <View onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize(v=>Math.abs(v.width-width)<1&&Math.abs(v.height-height)<1?v:{width,height});}} style={{flex:1,overflow:'hidden'}}>
   <View pointerEvents="none" style={StyleSheet.absoluteFill}>{frame.map((p,i)=><Text key={i} style={{position:'absolute',left:p.x,top:p.y,fontSize,color:c.text,transform:[{rotate:p.angle+'deg'}]}}>{letters[i]?.letter}</Text>)}</View>
   <View {...responder.panHandlers} accessibilityLabel="Swipe to scatter letters" style={[StyleSheet.absoluteFill,{touchAction:'none'} as any]}/>
  </View>
  <GlassGroup style={{padding:12,backgroundColor:'#c5a910'}}><Text style={{color:'#fff5ab',fontSize:16,flexShrink:1}}>Swipe the text until you’re happy with the result</Text></GlassGroup>
  <View style={{flexDirection:'row',justifyContent:'center',gap:12,alignItems:'center'}}><PillAction label="Cancel" disabled={busy} onPress={onCancel}/><View style={{backgroundColor:c.accent,borderRadius:999,opacity:moved?1:.4}}><IconAction icon="check" color="#fff" label="Lock note" disabled={busy||!moved} onPress={()=>onConfirm(captureScramble(particles.current,Math.max(0,size.width-fontSize),Math.max(0,size.height-fontSize)))}/></View></View>
 </View>;
}
