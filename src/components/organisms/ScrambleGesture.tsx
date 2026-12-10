import {useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,PanResponder,StyleSheet,ScrollView} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';
import {useColors} from '@/hooks/use-colors';
import {PillAction,GlassGroup,IconAction} from '@/components/molecules/Controls';
import {pushLetters,stepLetters,captureScramble,type Particle} from '@/domains/letterPhysics';
import {MediaDust} from '@/components/molecules/MediaDust';
import {AttachmentView} from '@/components/molecules/AttachmentView';
import {dustCount,dustRect,dustHeight,dustScale,DUST_MAX_PARTS,type DustRect} from '@/domains/mediaFragments';
import type {Attachment,ScramblePoint} from '@/domains/notes';
import {withoutAttachmentBlocks} from '@/domains/editorMedia';
type Mark=Particle&{letter?:string;attachment?:Attachment;asset?:number;rect?:DustRect};
export function ScrambleGesture({text,attachments,fontSize,busy,onConfirm,onCancel}:{text:string;attachments:Attachment[];fontSize:number;busy:boolean;onConfirm:(layout:ScramblePoint[],mediaLayout:ScramblePoint[][])=>void;onCancel:()=>void}){
 const c=useColors(),reduced=useReducedMotion();
 const [size,setSize]=useState({width:0,height:0}),[scrollY,setScrollY]=useState(0);
 const scroll=useRef<ScrollView>(null);
 const scene=useMemo(()=>{if(!size.width||!size.height)return {marks:[] as Mark[],media:[] as {attachment:Attachment;top:number;height:number}[],height:0};let row=0,col=0;const glyphWidth=fontSize*.62,max=Math.max(1,Math.floor(size.width/glyphWidth));
 const letters:Mark[]=Array.from(withoutAttachmentBlocks(text)).slice(0,240).flatMap(letter=>{if(letter==='\n'){row++;col=0;return [];}const x=col*glyphWidth,y=row*fontSize*1.48;if(++col>=max){row++;col=0;}return [{letter,x,y,vx:0,vy:0,angle:0,spin:0,width:glyphWidth,height:fontSize*1.15}];});
 let top=letters.length?(row+2)*fontSize*1.48:0;
 const media=attachments.slice(0,24).map(attachment=>{const height=dustHeight(attachment.kind,size.width),entry={attachment,top,height};top+=height+18;return entry;});
 const fragments=media.flatMap(({attachment,top},asset)=>Array.from({length:dustCount(attachment.kind)},(_,piece)=>{const rect=dustRect(attachment.kind,size.width,piece);return {attachment,asset,rect,x:rect.x,y:top+rect.y,vx:0,vy:0,angle:0,spin:0,width:rect.width,height:rect.height,fragment:true,scattered:false};}));
 return {marks:[...letters,...fragments],media,height:Math.max(size.height,top)};
 },[text,attachments,fontSize,size]);
 const marks:Mark[]=scene.marks;
 const particles=useRef<Particle[]>(marks),[frame,setFrame]=useState<Particle[]>(marks);
 const [moved,setMoved]=useState(false);const movedRef=useRef(false),active=useRef(false),origin=useRef({x:0,y:0}),last=useRef({x:0,y:0}),raf=useRef<number|null>(null);
 useEffect(()=>{if(raf.current!==null)cancelAnimationFrame(raf.current);raf.current=null;active.current=false;particles.current=marks;setFrame(marks);movedRef.current=false;setMoved(false);setScrollY(0);scroll.current?.scrollTo({y:0,animated:false});return()=>{if(raf.current!==null)cancelAnimationFrame(raf.current);raf.current=null;};},[marks]);
 const responder=useMemo(()=>{
  const tick=()=>{particles.current=stepLetters(particles.current,size.width,scene.height);setFrame(particles.current);if(active.current||particles.current.some(p=>Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.spin)>.1)){raf.current=requestAnimationFrame(tick);}else raf.current=null;};
  const end=()=>{active.current=false;};
  return PanResponder.create({
   onStartShouldSetPanResponder:()=>!busy,onMoveShouldSetPanResponder:()=>!busy,onStartShouldSetPanResponderCapture:()=>!busy,onMoveShouldSetPanResponderCapture:()=>!busy,
   onPanResponderGrant:e=>{active.current=true;const {pageX,pageY,locationX,locationY}=e.nativeEvent;origin.current={x:pageX-locationX,y:pageY-locationY};last.current={x:locationX,y:locationY};},
   onPanResponderMove:e=>{if(!active.current||busy)return;const x=e.nativeEvent.pageX-origin.current.x,y=e.nativeEvent.pageY-origin.current.y,dx=x-last.current.x,dy=y-last.current.y;last.current={x,y};if(Math.hypot(dx,dy)<.5)return;const before=particles.current;const after=pushLetters(before,x,y,dx,dy);if(!after.some((p,i)=>p!==before[i]))return;particles.current=after;if(!movedRef.current){movedRef.current=true;setMoved(true);}if(reduced){particles.current=stepLetters(particles.current,size.width,scene.height);setFrame(particles.current);}else if(raf.current===null)raf.current=requestAnimationFrame(tick);},
   onPanResponderRelease:end,onPanResponderTerminate:end,onPanResponderTerminationRequest:()=>false,onShouldBlockNativeResponder:()=>true
  });
 },[size,scene.height,busy,reduced]);
 function confirm(){const a:Particle[]=[],b:Particle[][]=attachments.slice(0,24).map(()=>[]);particles.current.forEach((p,i)=>{const mark=marks[i];if(mark?.asset!==undefined)b[mark.asset].push(p);else a.push(p);});onConfirm(captureScramble(a,size.width,scene.height),b.map(group=>captureScramble(group,size.width,scene.height,DUST_MAX_PARTS)));}
 const shattered=new Set<number>();frame.forEach((p,i)=>{if(p.scattered&&marks[i]?.asset!==undefined)shattered.add(marks[i].asset!);});
 const page=(direction:number)=>{const y=Math.max(0,Math.min(scene.height-size.height,scrollY+direction*size.height*.8));setScrollY(y);scroll.current?.scrollTo({y,animated:false});};
 return <View style={{flex:1,paddingHorizontal:20,paddingTop:12,paddingBottom:12,gap:12}}>
  <View onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize(v=>Math.abs(v.width-width)<1&&Math.abs(v.height-height)<1?v:{width,height});}} style={{flex:1,overflow:'hidden'}}>
   <ScrollView ref={scroll} scrollEnabled={false} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always">
    <View style={{height:scene.height,width:size.width,overflow:'hidden'}}>
     <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      {scene.media.map(({attachment,top,height},i)=>!shattered.has(i)&&top+height>=scrollY&&top<=scrollY+size.height?<View key={attachment.id} style={{position:'absolute',top,left:0,width:size.width,height}}><AttachmentView item={attachment}/></View>:null)}
      {frame.map((p,i)=>{const mark=marks[i];if(!mark||p.y+(p.height??fontSize)<scrollY-40||p.y>scrollY+size.height+40)return null;if(mark.attachment&&mark.rect&&mark.asset!==undefined){if(!shattered.has(mark.asset))return null;return <View key={i} style={{position:'absolute',left:p.x,top:p.y,transform:[{rotate:p.angle+'deg'}]}}><MediaDust attachment={mark.attachment} rect={mark.rect} scale={dustScale(!!p.scattered)}/></View>;}return <Text key={i} style={{position:'absolute',left:p.x,top:p.y,fontSize,color:c.text,transform:[{rotate:p.angle+'deg'}]}}>{mark.letter}</Text>;})}
     </View>
     <View {...responder.panHandlers} accessibilityLabel="Swipe to scatter letters and media" style={[StyleSheet.absoluteFill,{touchAction:'none'} as any]}/>
    </View>
   </ScrollView>
  </View>
  <GlassGroup style={{padding:12,backgroundColor:'#c5a910'}}><Text style={{color:'#fff5ab',fontSize:16,flexShrink:1}}>Swipe the note until you’re happy with the result</Text></GlassGroup>
  <View style={{flexDirection:'row',justifyContent:'center',gap:12,alignItems:'center'}}>{scene.height>size.height+1&&<><IconAction icon="chevronUp" label="Previous content" disabled={busy||scrollY<=0} onPress={()=>page(-1)}/><IconAction icon="chevronDown" label="Next content" disabled={busy||scrollY>=scene.height-size.height-1} onPress={()=>page(1)}/></>}<PillAction label="Cancel" disabled={busy} onPress={onCancel}/><View style={{backgroundColor:c.accent,borderRadius:999,opacity:moved?1:.4}}><IconAction icon="check" color="#fff" label="Lock note" disabled={busy||!moved} onPress={confirm}/></View></View>
 </View>;
}
