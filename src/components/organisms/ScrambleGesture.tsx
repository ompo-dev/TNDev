import {useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,PanResponder,StyleSheet} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';
import {useColors} from '@/hooks/use-colors';
import {AppIcon} from '@/components/atoms/AppIcon';
import {PillAction,GlassGroup,IconAction} from '@/components/molecules/Controls';
import {pushLetters,stepLetters,captureScramble,type Particle} from '@/domains/letterPhysics';
import {MediaFragment} from '@/components/molecules/MediaFragment';
import {MEDIA_PARTS,MEDIA_PIECE,fragmentOffset,mediaOrigin} from '@/domains/mediaFragments';
import type {Attachment,ScramblePoint} from '@/domains/notes';
type Mark=Particle&{letter?:string;attachment?:Attachment;asset?:number;piece?:number};
export function ScrambleGesture({text,attachments,fontSize,busy,onConfirm,onCancel}:{text:string;attachments:Attachment[];fontSize:number;busy:boolean;onConfirm:(layout:ScramblePoint[],mediaLayout:ScramblePoint[][])=>void;onCancel:()=>void}){
 const c=useColors(),reduced=useReducedMotion();
 const [size,setSize]=useState({width:0,height:0});
 const marks=useMemo<Mark[]>(()=>{if(!size.width||!size.height)return [];let row=0,col=0;const max=Math.max(8,Math.floor(size.width/(fontSize*.62)));
 const letters:Mark[]=Array.from(text).slice(0,240).flatMap(letter=>{if(letter==='\n'){row++;col=0;return [];}const x=col*fontSize*.62,y=row*fontSize*1.46;if(++col>=max){row++;col=0;}return [{letter,x:Math.min(x,Math.max(0,size.width-fontSize)),y:Math.min(y,Math.max(0,size.height-fontSize)),vx:0,vy:0,angle:0,spin:0,size:fontSize}];});
 const top=letters.length?(row+2)*fontSize*1.46:0;
 return [...letters,...attachments.slice(0,24).flatMap((attachment,asset)=>{const start=mediaOrigin(asset,size.width,size.height,top);return Array.from({length:MEDIA_PARTS},(_,piece)=>{const o=fragmentOffset(piece);return {attachment,asset,piece,x:start.x+o.x,y:start.y+o.y,vx:0,vy:0,angle:0,spin:0,size:MEDIA_PIECE};});})];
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
 function confirm(){const a:Particle[]=[],b:Particle[][]=attachments.slice(0,24).map(()=>[]);particles.current.forEach((p,i)=>{const mark=marks[i];if(mark?.asset!==undefined)b[mark.asset].push(p);else a.push(p);});onConfirm(captureScramble(a,Math.max(0,size.width-fontSize),Math.max(0,size.height-fontSize)),b.map(group=>captureScramble(group,Math.max(0,size.width-MEDIA_PIECE),Math.max(0,size.height-MEDIA_PIECE))));}
 return <View style={{flex:1,paddingHorizontal:20,paddingTop:12,paddingBottom:12,gap:12}}>
  <View onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize(v=>Math.abs(v.width-width)<1&&Math.abs(v.height-height)<1?v:{width,height});}} style={{flex:1,overflow:'hidden'}}>
   <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>{frame.map((p,i)=>{const mark=marks[i];return mark?.attachment?<View key={i} style={{position:'absolute',left:p.x,top:p.y,width:MEDIA_PIECE,height:MEDIA_PIECE,transform:[{rotate:p.angle+'deg'}]}}><MediaFragment attachment={mark.attachment} index={mark.piece??0}/></View>:<Text key={i} style={{position:'absolute',left:p.x,top:p.y,fontSize,color:c.text,transform:[{rotate:p.angle+'deg'}]}}>{mark?.letter}</Text>;})}</View>
   <View {...responder.panHandlers} accessibilityLabel="Swipe to scatter letters and media" style={[StyleSheet.absoluteFill,{touchAction:'none'} as any]}/>
  </View>
  <GlassGroup style={{padding:12,backgroundColor:'#c5a910'}}><Text style={{color:'#fff5ab',fontSize:16,flexShrink:1}}>Swipe the note until you’re happy with the result</Text></GlassGroup>
  <View style={{flexDirection:'row',justifyContent:'center',gap:12,alignItems:'center'}}><PillAction label="Cancel" disabled={busy} onPress={onCancel}/><View style={{backgroundColor:c.accent,borderRadius:999,opacity:moved?1:.4}}><IconAction icon="check" color="#fff" label="Lock note" disabled={busy||!moved} onPress={confirm}/></View></View>
 </View>;
}
