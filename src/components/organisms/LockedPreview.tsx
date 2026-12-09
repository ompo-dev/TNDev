import {useEffect,useMemo,useRef,useState} from 'react';
import {Animated,View,Text,useWindowDimensions,Easing} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';
import {useColors} from '@/hooks/use-colors';
import {PillAction} from '@/components/molecules/Controls';
import {Image} from 'expo-image';
import {resolveMediaUri} from '@/services/media';
import type {Attachment,ScramblePoint} from '@/domains/notes';
import {AppIcon} from '@/components/atoms/AppIcon';

function randomFor(id:string){let seed=0;for(const letter of id)seed=(Math.imul(seed,31)+letter.charCodeAt(0))>>>0;return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function LockedPreview({id,layout,mediaLayout,revealAttachments,busy,onReveal,revealText,onArranged,fontSize=18}:{id:string;layout?:ScramblePoint[];mediaLayout?:ScramblePoint[];revealAttachments:Attachment[];busy:boolean;onReveal:()=>void;revealText:string|null;onArranged:()=>void;fontSize?:number}){
  const c=useColors(),{height,width}=useWindowDimensions(),reduced=useReducedMotion();
  const [bounds,setBounds]=useState({width:Math.max(240,width-40),height:Math.max(325,height-345)});
  const progress=useRef(new Animated.Value(0)).current;
  const complete=useRef(onArranged);complete.current=onArranged;
  const revealing=revealText!==null;
  const marks=useMemo(()=>{
    const next=randomFor(id);
    // Unrelated decorative glyphs preserve the user-created geometry without exposing the secret.
    // Only authenticated plaintext participates in the restoration animation.
    const chars=revealText===null?Array.from({length:layout?.length??100},()=> 'abcdefghijklmnpqrstuvwxyz.,!? '[Math.floor(next()*29)]||'·'):Array.from(revealText).slice(0,240);
    const perLine=Math.max(10,Math.floor(bounds.width/(fontSize*.62)));
    let row=0,col=0,index=0;
    return chars.map((letter,i)=>{
      if(letter==='\n'){row++;col=0;}
      const endX=col*fontSize*.62,endY=row*fontSize*1.46;
      if(letter!=='\n'&&++col>=perLine){row++;col=0;}
      const p=letter==='\n'?undefined:layout?.[index++];return {letter,i,x:(p?.x??next())*Math.max(0,bounds.width-fontSize),y:(p?.y??next())*Math.max(0,bounds.height-fontSize),angle:p?.angle??next()*360-180,endX,endY};
    });
  },[id,layout,revealText,bounds,fontSize]);
  const tiles=useMemo(()=>{const n=revealing?revealAttachments.length:mediaLayout?.length??0;const tile=56,cols=Math.max(1,Math.floor(bounds.width/(tile+8)));const rows=Math.ceil(Array.from(revealText??'').length/Math.max(10,Math.floor(bounds.width/(fontSize*.62))));return Array.from({length:n},(_,i)=>{const p=mediaLayout?.[i],a=revealing?revealAttachments[i]:undefined;return {i,a,x:(p?.x??.5)*Math.max(0,bounds.width-tile),y:(p?.y??.5)*Math.max(0,bounds.height-tile),angle:p?.angle??0,endX:Math.min((i%cols)*(tile+8),Math.max(0,bounds.width-tile)),endY:Math.min((rows+1)*fontSize*1.46+Math.floor(i/cols)*(tile+8),Math.max(0,bounds.height-tile))};});},[revealing,revealAttachments,mediaLayout,bounds,fontSize,revealText]);
  useEffect(()=>{progress.setValue(0);if(!revealing)return;
    if(reduced){complete.current();return;}
    const animation=Animated.timing(progress,{toValue:1,duration:850,easing:Easing.out(Easing.cubic),useNativeDriver:true});
    animation.start(({finished})=>{if(finished)complete.current();});
    return ()=>animation.stop();
  },[revealing,progress,reduced]);
  return <View style={{minHeight:Math.max(400,height-270),justifyContent:'flex-end',alignItems:'center',gap:10,paddingBottom:18}}>
    <View onLayout={e=>{const {width,height}=e.nativeEvent.layout;setBounds(b=>b.width===width&&b.height===height?b:{width,height});}} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{position:'absolute',top:0,left:0,right:0,bottom:75,overflow:'hidden'}}>
      {marks.map(m=>m.letter==='\n'?null:<Animated.Text key={m.i} style={{position:'absolute',left:0,top:0,color:c.text,fontSize,opacity:revealing?progress.interpolate({inputRange:[0,.8,1],outputRange:[.8,1,.15]}):.7,transform:[{translateX:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.x,m.endX]}):m.x},{translateY:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.y,m.endY]}):m.y},{rotate:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.angle+'deg','0deg']}):m.angle+'deg'}]}}>{m.letter}</Animated.Text>)}
      {tiles.map(m=><Animated.View key={'media-'+m.i} style={{position:'absolute',left:0,top:0,width:56,height:56,borderRadius:12,overflow:'hidden',backgroundColor:c.backgroundElement,alignItems:'center',justifyContent:'center',opacity:revealing?progress.interpolate({inputRange:[0,.8,1],outputRange:[.8,1,.15]}):.75,transform:[{translateX:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.x,m.endX]}):m.x},{translateY:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.y,m.endY]}):m.y},{rotate:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.angle+'deg','0deg']}):m.angle+'deg'}]}}>{m.a?.kind==='image'?<Image source={resolveMediaUri(m.a.uri)} cachePolicy="none" style={{width:56,height:56}} contentFit="cover"/>:<AppIcon name={m.a?.kind==='audio'?'mic':m.a?.kind==='video'?'video':'lock'} size={24}/>}</Animated.View>)}
    </View>
    {!revealing&&<View style={{flexDirection:'row',gap:8,alignItems:'center',backgroundColor:c.surface,borderRadius:999,paddingLeft:12}}>
      <AppIcon name="lock"/>
      <PillAction label={busy?'Authenticating…':'Reveal Note'} disabled={busy} onPress={onReveal}/>
    </View>}
  </View>;
}
