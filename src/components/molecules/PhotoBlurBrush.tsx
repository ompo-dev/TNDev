import {useId} from 'react';
import {View,StyleSheet} from 'react-native';
import {Image} from 'expo-image';
import Svg,{Defs,ClipPath,Path,Filter,FeGaussianBlur,G,Image as SvgImage} from 'react-native-svg';
import {resolveMediaUri} from '@/services/media';
import type {Attachment} from '@/domains/notes';
// Existing native SVG clipping and Gaussian filter, no JS codec or pixel buffers.
export function PhotoBlurBrush({item,width,height,path}:{item:Attachment;width:number;height:number;path?:string}){
 const key='brush'+useId().replace(/[^a-zA-Z0-9]/g,''),uri=resolveMediaUri(item.uri);
 return <View pointerEvents="none" style={{width,height,borderRadius:22,overflow:'hidden'}}>
 <Image source={uri} cachePolicy="none" contentFit="cover" style={StyleSheet.absoluteFill}/>
 {!!path&&<Svg width={width} height={height} style={StyleSheet.absoluteFill}><Defs><ClipPath id={key+'clip'}><Path d={path}/></ClipPath><Filter id={key+'blur'} x="0%" y="0%" width="100%" height="100%"><FeGaussianBlur stdDeviation={18}/></Filter></Defs><G clipPath={'url(#'+key+'clip)'}><SvgImage href={{uri}} x={0} y={0} width={width} height={height} preserveAspectRatio="xMidYMid slice" filter={'url(#'+key+'blur)'}/></G></Svg>}
 </View>;
}
