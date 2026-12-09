import {useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,PanResponder,StyleSheet} from 'react-native';
import {Image} from 'expo-image';
import {useReducedMotion} from 'react-native-reanimated';
import {useColors} from '@/hooks/use-colors';
import {AppIcon} from '@/components/atoms/AppIcon';
import {PillAction,GlassGroup,IconAction} from '@/components/molecules/Controls';
import {pushLetters,stepLetters,captureScramble,type Particle} from '@/domains/letterPhysics';
import {resolveMediaUri} from '@/services/media';
import type {Attachment,ScramblePoint} from '@/domains/notes';
const TILE=56;
type Mark=Particle&{letter?:string;attachment?:Attachment};
export function ScrambleGesture({text,attachments,fontSize,busy,onConfirm,onCancel}:{text:string;attachments:Attachment[];fontSize:number;busy:boolean;onConfirm:(layout:ScramblePoint[],mediaLayout:ScramblePoint[])=>void;onCancel:()=>void}){
 const c=useColors(),reduced=useReducedMotion();
 const [size,setSize]=useState({width:0,height:0});
 const marks=useMemo<Mark[]>(()=>{if(!size.width||!size.height)return [];let row=0,col=0;const max=Math.max(8,Math.floor(size.width/(fontSize*.62)));
 const letters:Mark[]=Array.from(text).slice(0,240).flatMap(letter=>{if(letter==='\n'){row++;col=0;return [];}const x=col*fontSize*.62,y=row*fontSize*1.46;if(++col>=max){row++;col=0;}return [{letter,x:Math.min(x,Math.max(0,size.width-fontSize)),y:Math.min(y,Math.max(0,size.height-fontSize)),vx:0,vy:0,angle:0,spin:0,size:fontSize}];});
 const columns=Math.max(1,Math.floor(size.width/(TILE+8)));
 const top=Math.min(Math.max(0,size.height-TILE),letters.length?(row+2)*fontSize*1.46:0);
 return [...letters,...attachments.slice(0,24).map((attachment,i)=>({attachment,x:Math.min((i%columns)*(TILE+8),Math.max(0,size.width-TILE)),y:Math.min(top+Math.floor(i/columns)*(TILE+8),Math.max(0,size.height-TILE)),vx:0,vy:0,angle:0,spin:0,size:TILE}))];
 },[text,attachments,fontSize,size]);
 const particles=useRef<Particle[]>(marks),[frame,setFrame]=useState<Particle[]>(marks);
 const [moved,setMoved]=useState(false);const movedRef=useRef(false),active=useRef(false),origin=useRef({x:0,y:0}),last=useRef({x:0,y:0}),raf=useRef<number|null>(null);
 useEffect(()=>{if(raf.current!==null)cancelAnimationFrame(raf.current);raf.current=null;active.current=false;particles.current=marks;setFrame(marks);movedRef.current=false;setMoved(false);return()=>{if(raf.current!==null)cancelAnimationFrame(raf.current);raf.current=null;};},[marks]);
 const responder=useMemo(()=>{
  const tick=()=>{particles.current=stepLetters(particles.current,size.width,size.height);setFrame(particles.current);if(active.current||particles.current.some(p=>Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.spin)>.1)){raf.current=requestAnimationFrame(tick);}else raf.current=null;};
  const end=()=>{active.current=false;};
  return PanResponder.create({
   onStartShouldSetPanResponder:()=>!busy,onMoveShouldSetPanResponder:()=>!busy,onStartShouldSetPanResponderCapture:()=>!busy,onMoveShouldSetPanResponderCapture:()=>!busy,
   onPanResponderGrant:e=>{active.current=true;const {pageX,pageY,locationX,locationY}=e.nativeEvent;origin.current={x:pageX-locationX,y:pageY-locationY};last.current={x:locationX,y:locationY};},
   onPanResponderMove:e=>{if(!active.current||busy)return;const x=e.nativeEvent.pageX-origin.current.x,y=e.nativeEvent.pageY-origin.current.y,dx=x-last.current.x,dy=y-last.current.y;last.current={x,y};if(Math.hypot(dx,dy)<.5)return;const before=particles.current;const after=pushLetters(before,x,y,dx,dy);if(!after.some((p,i)=>p!==before[i]))return;particles.current=after;if(!movedRef.current){movedRef.current=true;setMoved(true);}if(reduced){particles.current=stepLetters(particles.current,size.width,size.height);setFrame(particles.current);}else if(raf.current===null)raf.current=requestAnimationFrame(tick);},
   onPanResponderRelease:end,onPanResponderTerminate:end,onPanResponderTerminationRequest:()=>false,onShouldBlockNativeResponder:()=>true
  });
 },[size,busy,reduced]);
 function confirm(){const a:Particle[]=[],b:Particle[]=[];particles.current.forEach((p,i)=>(marks[i]?.attachment?b:a).push(p));onConfirm(captureScramble(a,Math.max(0,size.width-fontSize),Math.max(0,size.height-fontSize)),captureScramble(b,Math.max(0,size.width-TILE),Math.max(0,size.height-TILE)));}
 return <View style={{flex:1,paddingHorizontal:20,paddingTop:12,paddingBottom:12,gap:12}}>
  <View onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize(v=>Math.abs(v.width-width)<1&&Math.abs(v.height-height)<1?v:{width,height});}} style={{flex:1,overflow:'hidden'}}>
   <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>{frame.map((p,i)=>{const mark=marks[i];return mark?.attachment?<View key={i} style={{position:'absolute',left:p.x,top:p.y,width:TILE,height:TILE,borderRadius:12,overflow:'hidden',backgroundColor:c.backgroundElement,alignItems:'center',justifyContent:'center',transform:[{rotate:p.angle+'deg'}]}}>{mark.attachment.kind==='image'?<Image source={resolveMediaUri(mark.attachment.uri)} cachePolicy="none" style={{width:TILE,height:TILE}} contentFit="cover"/>:<AppIcon name={mark.attachment.kind==='audio'?'mic':'video'} color={c.text} size={26}/>}</View>:<Text key={i} style={{position:'absolute',left:p.x,top:p.y,fontSize,color:c.text,transform:[{rotate:p.angle+'deg'}]}}>{mark?.letter}</Text>;})}</View>
   <View {...responder.panHandlers} accessibilityLabel="Swipe to scatter letters and media" style={[StyleSheet.absoluteFill,{touchAction:'none'} as any]}/>
  </View>
  <GlassGroup style={{padding:12,backgroundColor:'#c5a910'}}><Text style={{color:'#fff5ab',fontSize:16,flexShrink:1}}>Swipe the note until you’re happy with the result</Text></GlassGroup>
  <View style={{flexDirection:'row',justifyContent:'center',gap:12,alignItems:'center'}}><PillAction label="Cancel" disabled={busy} onPress={onCancel}/><View style={{backgroundColor:c.accent,borderRadius:999,opacity:moved?1:.4}}><IconAction icon="check" color="#fff" label="Lock note" disabled={busy||!moved} onPress={confirm}/></View></View>
 </View>;
}
