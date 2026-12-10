import {useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,PanResponder,StyleSheet,ScrollView} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';
import {useColors} from '@/hooks/use-colors';
import {PillAction,GlassGroup,IconAction} from '@/components/molecules/Controls';
import {pushLetters,stepLetters,captureScramble,type Particle} from '@/domains/letterPhysics';
import {PhotoBlurBrush} from '@/components/molecules/PhotoBlurBrush';
import {useAudioPlayer} from 'expo-audio';
import {createNoise} from '@/services/noise';
import {createBlurMask,paintBlur,blurPath,markNoiseRange} from '@/domains/pixelBrush';
import {NoiseAudio} from '@/components/molecules/ObscuredMedia';
import type {MediaMask} from '@/domains/mediaMask';
import {scrambleGlyphs,projectBlocks,type ScrambleGlyph} from '@/domains/editorBlocks';
import {AttachmentView} from '@/components/molecules/AttachmentView';
import {dustHeight,type DustRect} from '@/domains/mediaFragments';
import type {Attachment,ScramblePoint} from '@/domains/notes';

type Mark=Particle&{letter?:string;glyph?:ScrambleGlyph;attachment?:Attachment;asset?:number;rect?:DustRect;piece?:number};
export function ScrambleGesture({text,attachments,fontSize,busy,onConfirm,onCancel}:{text:string;attachments:Attachment[];fontSize:number;busy:boolean;onConfirm:(layout:ScramblePoint[],mediaLayout:ScramblePoint[][],mask:MediaMask[])=>void;onCancel:()=>void}){
 const c=useColors(),reduced=useReducedMotion();
 const [size,setSize]=useState({width:0,height:0}),[scrollY,setScrollY]=useState(0);
 const scroll=useRef<ScrollView>(null);

 const masks=useRef(new Map<string,Uint8Array>()),[previews,setPreviews]=useState<Record<string,string>>({}),[noiseMasks,setNoiseMasks]=useState<Record<string,boolean[]>>({}),maskRef=useRef<Record<string,boolean[]>>({});
 const [noiseSource,setNoiseSource]=useState<string|null>(null);const noisePlayer=useAudioPlayer(noiseSource);const noisePlaying=useRef(false);useEffect(()=>{try{const n=createNoise();setNoiseSource(n.uri);return()=>n.dispose();}catch{}},[]);useEffect(()=>{noisePlayer.loop=true;return()=>{try{noisePlayer.pause();}catch{}};},[noisePlayer]);const noiseRef=useRef(noisePlayer);noiseRef.current=noisePlayer;
 const setNoisePlaying=(v:boolean)=>{if(noisePlaying.current===v)return;noisePlaying.current=v;try{if(v)noiseRef.current.play();else noiseRef.current.pause();}catch{}};
 const scene=useMemo(()=>{if(!size.width||!size.height)return {marks:[] as Mark[],media:[] as {attachment:Attachment;top:number;height:number}[],height:0};let lineY=0,lineX=0,lineHeight=fontSize*1.48;
 const letters:Mark[]=[],media:{attachment:Attachment;top:number;height:number}[]=[];let remaining=240;
 const addMedia=(attachment:Attachment)=>{if(lineX){lineY+=lineHeight;lineX=0;}const height=dustHeight(attachment.kind,size.width);media.push({attachment,top:lineY,height});lineY+=height+12;lineHeight=fontSize*1.48;};
 const used=new Set<string>();
 for(const block of projectBlocks(text)){if(block.kind==='attachment'){const item=attachments.find(a=>a.id===block.attachmentId);if(item&&!used.has(item.id)){used.add(item.id);addMedia(item);}continue;}if(remaining<=0)continue;
  for(const glyph of scrambleGlyphs(block.raw,fontSize).slice(0,remaining)){const letter=glyph.letter;if(letter==='\n')continue;const width=glyph.size*(/\p{Extended_Pictographic}/u.test(letter)?1:.62);if(lineX+width>size.width){lineY+=lineHeight;lineX=0;lineHeight=fontSize*1.48;}letters.push({letter,glyph,x:lineX,y:lineY,vx:0,vy:0,angle:0,spin:0,width,height:glyph.size*1.15});lineX+=width;lineHeight=Math.max(lineHeight,glyph.size*1.48);remaining--;}
  lineY+=lineHeight;lineX=0;lineHeight=fontSize*1.48;
 }
 for(const a of attachments.slice(0,24))if(!used.has(a.id))addMedia(a);
 return {marks:letters,media,height:Math.max(size.height,lineY+12)};
 },[text,attachments,fontSize,size]);
 const marks:Mark[]=scene.marks;
 const particles=useRef<Particle[]>(marks),[frame,setFrame]=useState<Particle[]>(marks);
 const [moved,setMoved]=useState(false);const movedRef=useRef(false),active=useRef(false),origin=useRef({x:0,y:0}),last=useRef({x:0,y:0}),raf=useRef<number|null>(null);
 useEffect(()=>{if(raf.current!==null)cancelAnimationFrame(raf.current);raf.current=null;active.current=false;particles.current=marks;setFrame(marks);movedRef.current=false;setMoved(false);masks.current.clear();setPreviews({});maskRef.current={};setNoiseMasks({});setScrollY(0);scroll.current?.scrollTo({y:0,animated:false});return()=>{if(raf.current!==null)cancelAnimationFrame(raf.current);raf.current=null;};},[marks]);
 const responder=useMemo(()=>{
  let lastFrame=0;const tick=(now:number)=>{if(now-lastFrame<32){raf.current=requestAnimationFrame(tick);return;}lastFrame=now;particles.current=stepLetters(particles.current,size.width,scene.height);setFrame(particles.current);if(active.current||particles.current.some(p=>Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.spin)>.1)){raf.current=requestAnimationFrame(tick);}else raf.current=null;};
  const end=()=>{active.current=false;setNoisePlaying(false);};
  return PanResponder.create({
   onStartShouldSetPanResponder:()=>!busy,onMoveShouldSetPanResponder:()=>!busy,onStartShouldSetPanResponderCapture:()=>!busy,onMoveShouldSetPanResponderCapture:()=>!busy,
   onPanResponderGrant:e=>{active.current=true;const {pageX,pageY,locationX,locationY}=e.nativeEvent;origin.current={x:pageX-locationX,y:pageY-locationY};last.current={x:locationX,y:locationY};},
   onPanResponderMove:e=>{if(!active.current||busy)return;const x=e.nativeEvent.pageX-origin.current.x,y=e.nativeEvent.pageY-origin.current.y,dx=x-last.current.x,dy=y-last.current.y;last.current={x,y};if(Math.hypot(dx,dy)<.5)return;const before=particles.current;const after=pushLetters(before,x,y,dx,dy);const hit=scene.media.filter(m=>Math.max(y,y-dy)>=m.top&&Math.min(y,y-dy)<=m.top+m.height);let mediaHit=false;setNoisePlaying(hit.some(m=>m.attachment.kind==='audio'));for(const m of hit){const id=m.attachment.id;if(m.attachment.kind==='image'){const mask=masks.current.get(id)??createBlurMask();if(paintBlur(mask,size.width,m.height,x-dx,y-dy-m.top,x,y-m.top)){masks.current.set(id,mask);const path=blurPath(mask,size.width,m.height);setPreviews(v=>({...v,[id]:path}));mediaHit=true;}}else if(m.attachment.kind==='audio'){const mask=maskRef.current[id]??Array(68).fill(false);markNoiseRange(mask,(x-dx)/size.width*68,x/size.width*68);maskRef.current[id]=mask;setNoiseMasks({...maskRef.current,[id]:[...mask]});mediaHit=true;}else {mediaHit=true;}}if(!mediaHit&&!after.some((p,i)=>p!==before[i]))return;particles.current=after;if(!movedRef.current){movedRef.current=true;setMoved(true);}if(reduced){particles.current=stepLetters(particles.current,size.width,scene.height);setFrame(particles.current);}else if(raf.current===null)raf.current=requestAnimationFrame(tick);},
   onPanResponderRelease:end,onPanResponderTerminate:end,onPanResponderTerminationRequest:()=>false,onShouldBlockNativeResponder:()=>true
  });
 },[size,scene,busy,reduced]);
 function confirm(){setNoisePlaying(false);onConfirm(captureScramble(particles.current,size.width,scene.height),[],scene.media.map(m=>({kind:m.attachment.kind,y:m.top/Math.max(1,scene.height),extent:Math.min(100,scene.height/Math.max(1,size.width))})));}
 const page=(direction:number)=>{const y=Math.max(0,Math.min(scene.height-size.height,scrollY+direction*size.height*.8));setScrollY(y);scroll.current?.scrollTo({y,animated:false});};
 return <View style={{flex:1,paddingHorizontal:20,paddingTop:12,paddingBottom:12,gap:12}}>
  <View onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize(v=>Math.abs(v.width-width)<1&&Math.abs(v.height-height)<1?v:{width,height});}} style={{flex:1,overflow:'hidden'}}>
   <ScrollView ref={scroll} scrollEnabled={false} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always">
    <View style={{height:scene.height,width:size.width,overflow:'hidden'}}>
     <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      {scene.media.map(({attachment,top,height})=>top+height>=scrollY&&top<=scrollY+size.height?<View key={attachment.id} style={{position:'absolute',top,left:0,width:size.width,height}}>{attachment.kind==='image'?<PhotoBlurBrush item={attachment} width={size.width} height={height} path={previews[attachment.id]}/>:attachment.kind==='audio'&&noiseMasks[attachment.id]?<NoiseAudio id={attachment.id} interactive={false} mask={noiseMasks[attachment.id]} original={attachment}/>:<AttachmentView item={attachment}/>}</View>:null)}
      {frame.map((p,i)=>{const mark=marks[i];if(!mark||mark.attachment||p.y+(p.height??fontSize)<scrollY-40||p.y>scrollY+size.height+40)return null;return <Text key={i} style={{position:'absolute',left:p.x,top:p.y,fontSize:mark.glyph?.size??fontSize,fontWeight:mark.glyph?.weight,fontStyle:mark.glyph?.italic?'italic':'normal',textDecorationLine:mark.glyph?.strike?'line-through':'none',color:mark.glyph?.accent?c.accent:c.text,transform:[{rotate:p.angle+'deg'}]}}>{mark.letter}</Text>;})}
     </View>
     <View {...responder.panHandlers} accessibilityLabel="Swipe to scatter letters and media" style={[StyleSheet.absoluteFill,{touchAction:'none'} as any]}/>
    </View>
   </ScrollView>
  </View>
  <GlassGroup style={{padding:12,backgroundColor:'#c5a910'}}><Text style={{color:'#fff5ab',fontSize:16,flexShrink:1}}>Swipe the note until you’re happy with the result</Text></GlassGroup>
  <View style={{flexDirection:'row',justifyContent:'center',gap:12,alignItems:'center'}}>{scene.height>size.height+1&&<><IconAction icon="chevronUp" label="Previous content" disabled={busy||scrollY<=0} onPress={()=>page(-1)}/><IconAction icon="chevronDown" label="Next content" disabled={busy||scrollY>=scene.height-size.height-1} onPress={()=>page(1)}/></>}<PillAction label="Cancel" disabled={busy} onPress={onCancel}/><View style={{backgroundColor:c.accent,borderRadius:999,opacity:moved?1:.4}}><IconAction icon="check" color="#fff" label="Lock note" disabled={busy||!moved} onPress={confirm}/></View></View>
 </View>;
}
