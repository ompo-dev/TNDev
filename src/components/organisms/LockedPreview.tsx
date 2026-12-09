import {useEffect,useMemo,useRef,useState} from 'react';
import {Animated,View,Text,useWindowDimensions,Easing} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';
import {useColors} from '@/hooks/use-colors';
import {PillAction} from '@/components/molecules/Controls';
import type {ScramblePoint} from '@/domains/notes';
import {AppIcon} from '@/components/atoms/AppIcon';

function randomFor(id:string){let seed=0;for(const letter of id)seed=(Math.imul(seed,31)+letter.charCodeAt(0))>>>0;return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function LockedPreview({id,layout,busy,onReveal,revealText,onArranged,fontSize=18}:{id:string;layout?:ScramblePoint[];busy:boolean;onReveal:()=>void;revealText:string|null;onArranged:()=>void;fontSize?:number}){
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
  useEffect(()=>{progress.setValue(0);if(!revealing)return;
    if(reduced){complete.current();return;}
    const animation=Animated.timing(progress,{toValue:1,duration:850,easing:Easing.out(Easing.cubic),useNativeDriver:true});
    animation.start(({finished})=>{if(finished)complete.current();});
    return ()=>animation.stop();
  },[revealing,progress,reduced]);
  return <View style={{minHeight:Math.max(400,height-270),justifyContent:'flex-end',alignItems:'center',gap:10,paddingBottom:18}}>
    <View onLayout={e=>{const {width,height}=e.nativeEvent.layout;setBounds(b=>b.width===width&&b.height===height?b:{width,height});}} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{position:'absolute',top:0,left:0,right:0,bottom:75,overflow:'hidden'}}>
      {marks.map(m=>m.letter==='\n'?null:<Animated.Text key={m.i} style={{position:'absolute',left:0,top:0,color:c.text,fontSize,opacity:revealing?progress.interpolate({inputRange:[0,.8,1],outputRange:[.8,1,.15]}):.7,transform:[{translateX:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.x,m.endX]}):m.x},{translateY:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.y,m.endY]}):m.y},{rotate:revealing?progress.interpolate({inputRange:[0,1],outputRange:[m.angle+'deg','0deg']}):m.angle+'deg'}]}}>{m.letter}</Animated.Text>)}
    </View>
    {!revealing&&<View style={{flexDirection:'row',gap:8,alignItems:'center',backgroundColor:c.surface,borderRadius:999,paddingLeft:12}}>
      <AppIcon name="lock"/>
      <PillAction label={busy?'Authenticating…':'Reveal Note'} disabled={busy} onPress={onReveal}/>
    </View>}
  </View>;
}
