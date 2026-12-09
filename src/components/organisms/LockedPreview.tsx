import {useMemo} from 'react';
import {View,Text,useWindowDimensions} from 'react-native';
import {useColors} from '@/hooks/use-colors';
import {PillAction} from '@/components/molecules/Controls';
import {AppIcon} from '@/components/atoms/AppIcon';

// Decorative glyphs are independent of the real note: a locked preview never
// displays any character of its content or derives its shape from its length.
export function LockedPreview({id,busy,onReveal}:{id:string;busy:boolean;onReveal:()=>void}){
  const c=useColors(),{height}=useWindowDimensions();
  const marks=useMemo(()=>{
    let seed=0;
    for(const letter of id)seed=(Math.imul(seed,31)+letter.charCodeAt(0))>>>0;
    const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    return Array.from({length:100},()=>({x:next()*92,y:next()*96,angle:next()*360,letter:'abcdefghijklmnpqrstuvwxyz.,!? '[Math.floor(next()*29)]||'·'}));
  },[id]);
  return <View style={{minHeight:Math.max(400,height-270),justifyContent:'flex-end',alignItems:'center',gap:10,paddingBottom:18}}>
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{position:'absolute',top:0,left:0,right:0,bottom:75,overflow:'hidden'}}>
      {marks.map((m,i)=><Text key={i} style={{position:'absolute',left:`${m.x}%`,top:`${m.y}%`,color:c.text,fontSize:20,opacity:.7,transform:[{rotate:`${m.angle}deg`}]}}>{m.letter}</Text>)}
    </View>
    <View style={{flexDirection:'row',gap:8,alignItems:'center',backgroundColor:c.surface,borderRadius:999,paddingLeft:12}}>
      <AppIcon name="lock"/>
      <PillAction label={busy?'Authenticating…':'Reveal Note'} disabled={busy} onPress={onReveal}/>
    </View>
  </View>;
}
