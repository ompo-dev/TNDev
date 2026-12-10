import {useEffect,useMemo,useRef,useState} from 'react';
import {Animated,View,Text,useWindowDimensions,Easing} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';
import {useColors} from '@/hooks/use-colors';
import {PillAction} from '@/components/molecules/Controls';
import {MediaDust} from '@/components/molecules/MediaDust';
import {MediaFragment} from '@/components/molecules/MediaFragment';
import {MEDIA_PARTS,MEDIA_PIECE,fragmentOffset,fragmentPoint,mediaOrigin,dustRect,dustCount,dustHeight,DUST_AUDIO_COLUMNS,DUST_AUDIO_ROWS} from '@/domains/mediaFragments';
import type {Attachment,ScramblePoint} from '@/domains/notes';
import {scrambleGlyphs,scrambleDisplay,projectBlocks,type ScrambleGlyph} from '@/domains/editorBlocks';
import {imageColors} from '@/services/mediaAnalysis';
import {ShuffledPhoto,NoiseAudio} from '@/components/molecules/ObscuredMedia';
import type {MediaMask} from '@/domains/mediaMask';
import {AppIcon} from '@/components/atoms/AppIcon';

function randomFor(id:string){let seed=0;for(const letter of id)seed=(Math.imul(seed,31)+letter.charCodeAt(0))>>>0;return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function LockedPreview({id,layout,mediaLayout,mediaFragments,mediaDust,mediaMask,revealAttachments,busy,onReveal,revealText,onArranged,fontSize=18}:{id:string;layout?:ScramblePoint[];mediaLayout?:ScramblePoint[];mediaFragments?:ScramblePoint[][];mediaDust?:ScramblePoint[][];mediaMask?:MediaMask[];revealAttachments:Attachment[];busy:boolean;onReveal:()=>void;revealText:string|null;onArranged:()=>void;fontSize?:number}){
  const c=useColors(),{height,width}=useWindowDimensions(),reduced=useReducedMotion();
  const [bounds,setBounds]=useState({width:Math.max(240,width-40),height:Math.max(325,height-345)});
  const progress=useRef(new Animated.Value(0)).current;
  const complete=useRef(onArranged);complete.current=onArranged;
  const revealing=revealText!==null;
  const maskHeight=mediaMask?.length?Math.max(height-345,...mediaMask.map(m=>(m.y*(m.extent??1.5)*bounds.width)+dustHeight(m.kind,bounds.width)+12)):0;
  const orderedMedia=useMemo(()=>{if(!revealing)return [];const ids=projectBlocks(revealText??'').flatMap(b=>b.attachmentId?[b.attachmentId]:[]);return [...ids.map(id=>revealAttachments.find(a=>a.id===id)).filter((a):a is Attachment=>!!a),...revealAttachments.filter(a=>!ids.includes(a.id))];},[revealing,revealText,revealAttachments]);
  const [palette,setPalette]=useState<Record<string,string[]>>({}),[analyzed,setAnalyzed]=useState(false);
  useEffect(()=>{let live=true;setPalette({});setAnalyzed(false);if(!revealing)return;void Promise.all(revealAttachments.filter(a=>a.kind==='image').map(async a=>[a.id,await imageColors(a)] as const)).then(values=>{if(live){setPalette(Object.fromEntries(values));setAnalyzed(true);}});return()=>{live=false;};},[revealing,revealAttachments]);
  const marks=useMemo(()=>{
    const next=randomFor(id);
    // Unrelated decorative glyphs preserve the user-created geometry without exposing the secret.
    // Only authenticated plaintext participates in the restoration animation.
    const chars:ScrambleGlyph[]=revealText===null?Array.from({length:layout?.length??100},()=>({letter:'abcdefghijklmnpqrstuvwxyz.,!? '[Math.floor(next()*29)]||'·',size:fontSize})):scrambleGlyphs(revealText,fontSize).slice(0,240);
    const perLine=Math.max(10,Math.floor(bounds.width/(fontSize*.62)));
    let row=0,col=0,index=0;
    return chars.map((glyph,i)=>{const letter=glyph.letter;
      if(letter==='\n'){row++;col=0;}
      const endX=col*fontSize*.62,endY=row*fontSize*1.46;
      if(letter!=='\n'&&++col>=perLine){row++;col=0;}
      const p=letter==='\n'?undefined:layout?.[index++];return {letter,glyph,i,x:(p?.x??next())*Math.max(0,bounds.width-fontSize),y:(p?.y??next())*Math.max(0,bounds.height-fontSize),angle:p?.angle??next()*360-180,endX,endY};
    });
  },[id,layout,revealText,bounds,fontSize]);
  const tiles=useMemo(()=>{if(mediaMask?.length)return [];const count=mediaDust?.length??(revealing?revealAttachments.length:mediaFragments?.length??mediaLayout?.length??0);const rows=Math.ceil(Array.from(scrambleDisplay(revealText??'')).length/Math.max(10,Math.floor(bounds.width/(fontSize*.62))));let top=(rows+1)*fontSize*1.48;return Array.from({length:count},(_,asset)=>{const a= revealing?revealAttachments[asset]:undefined;const dust=mediaDust?.[asset];if(dust?.length){const kind=a?.kind??(dust.length===DUST_AUDIO_COLUMNS*DUST_AUDIO_ROWS?'audio':'image');const originY=top;top+=dustHeight(kind,bounds.width)+18;return dust.map((p,piece)=>{const rect=dustRect(kind,bounds.width,piece);return {i:asset*1000+piece,piece,a,rect,x:p.x*Math.max(0,bounds.width-rect.width*.42),y:p.y*Math.max(0,bounds.height-rect.height*.42),angle:p.angle,endX:rect.x,endY:originY+rect.y};});}const origin=mediaOrigin(asset,bounds.width,bounds.height,(rows+1)*fontSize*1.46);return Array.from({length:MEDIA_PARTS},(_,piece)=>{const p=fragmentPoint(mediaFragments,mediaLayout,asset,piece),o=fragmentOffset(piece);return {i:asset*1000+piece,piece,a,rect:undefined,x:p.x*Math.max(0,bounds.width-MEDIA_PIECE),y:p.y*Math.max(0,bounds.height-MEDIA_PIECE),angle:p.angle,endX:origin.x+o.x,endY:origin.y+o.y};});}).flat();},[revealing,revealAttachments,mediaFragments,mediaDust,mediaMask,mediaLayout,bounds,fontSize,revealText]);
  useEffect(()=>{progress.setValue(0);if(!revealing||!analyzed)return;
    if(reduced){complete.current();return;}
    let cancelled=false,completed=false;
    const finish=()=>{if(cancelled||completed)return;completed=true;complete.current();};
    const animation=Animated.timing(progress,{toValue:1,duration:850,easing:Easing.out(Easing.cubic),useNativeDriver:true});
    const fallback=setTimeout(finish,1000);
    animation.start(({finished})=>{if(finished)finish();});
    return ()=>{cancelled=true;clearTimeout(fallback);animation.stop();};
  },[revealing,analyzed,progress,reduced]);
  return <View style={{minHeight:Math.max(400,height-270,maskHeight+75),justifyContent:'flex-end',alignItems:'center',gap:10,paddingBottom:18}}>
    <View onLayout={e=>{const {width,height}=e.nativeEvent.layout;setBounds(b=>b.width===width&&b.height===height?b:{width,height});}} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{position:'absolute',top:0,left:0,right:0,bottom:75,overflow:'hidden'}}>
      {marks.map(m=>m.letter==='\n'?null:<Animated.Text key={m.i} style={{position:'absolute',left:0,top:0,color:m.glyph.accent?c.accent:c.text,fontSize:m.glyph.size,fontWeight:m.glyph.weight,fontStyle:m.glyph.italic?'italic':'normal',textDecorationLine:m.glyph.strike?'line-through':'none',opacity:revealing?progress.interpolate({inputRange:[0,.8,1],outputRange:[.8,1,.15]}):.7,transform:[{translateX:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.x,m.endX]}):m.x},{translateY:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.y,m.endY]}):m.y},{rotate:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.angle+'deg','0deg']}):m.angle+'deg'}]}}>{m.letter}</Animated.Text>)}
      {tiles.map(m=><Animated.View key={'media-'+m.i} style={{position:'absolute',left:0,top:0,width:m.rect?m.rect.width:MEDIA_PIECE,height:m.rect?m.rect.height:MEDIA_PIECE,opacity:revealing?progress.interpolate({inputRange:[0,.8,1],outputRange:[.8,1,.15]}):.75,transform:[{translateX:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.x,m.endX]}):m.x},{translateY:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.y,m.endY]}):m.y},{rotate:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.angle+'deg','0deg']}):m.angle+'deg'}]}}>{m.rect?<Animated.View style={{transform:[{scale:revealing?progress.interpolate({inputRange:[0,1],outputRange:[.42,1]}):.42}]}}><MediaDust attachment={m.a} rect={m.rect} color={m.a?palette[m.a.id]?.[m.piece]:undefined}/></Animated.View>:<MediaFragment attachment={m.a} index={m.piece}/>}</Animated.View>)}
    </View>
    {mediaMask?.length?<View pointerEvents="box-none" style={{position:'absolute',top:0,left:0,right:0,bottom:75}}>{mediaMask.map((mask,i)=><View key={i} style={{position:'absolute',top:mask.y*(mask.extent??1.5)*bounds.width,left:0,right:0}}>{mask.kind==='audio'?<NoiseAudio id={id+'-'+i} interactive={!revealing}/>:mask.kind==='image'?<ShuffledPhoto id={id+'-'+i} item={revealing&&orderedMedia[i]?.kind==='image'?orderedMedia[i]:undefined}/>:<View style={{height:64,alignItems:'center',justifyContent:'center'}}><AppIcon name={mask.kind==='video'?'video':'fileText'}/></View>}</View>)}</View>:null}
    {!revealing&&<View style={{flexDirection:'row',gap:8,alignItems:'center',backgroundColor:c.surface,borderRadius:999,paddingLeft:12}}>
      <AppIcon name="lock"/>
      <PillAction label={busy?'Authenticating…':'Reveal Note'} disabled={busy} onPress={onReveal}/>
    </View>}
  </View>;
}
