import {View} from 'react-native';
import {Image} from 'expo-image';
import {useColors} from '@/hooks/use-colors';
import {resolveMediaUri} from '@/services/media';
import {MEDIA_GRID,MEDIA_PIECE,fragmentOffset} from '@/domains/mediaFragments';
import type {Attachment} from '@/domains/notes';
/** Render an independently movable crop, never a copy of the source file.
 * Unauthenticated views deliberately contain no pixels, audio samples or IDs. */
export function MediaFragment({attachment,index}:{attachment?:Attachment;index:number}){
 const c=useColors(),o=fragmentOffset(index),size=MEDIA_GRID*MEDIA_PIECE;
 return <View pointerEvents="none" style={{width:MEDIA_PIECE,height:MEDIA_PIECE,overflow:'hidden',alignItems:'center',justifyContent:'center',backgroundColor:c.backgroundElement}}>
 {attachment?.kind==='image'?<Image source={resolveMediaUri(attachment.uri)} cachePolicy="none" contentFit="cover" style={{position:'absolute',width:size,height:size,left:-o.x,top:-o.y}}/>:
 attachment?.kind==='audio'?<View style={{width:4,borderRadius:2,height:5+((index*7+3)%14),backgroundColor:c.accent}}/>:
 <View style={{width:MEDIA_PIECE-2,height:MEDIA_PIECE-2,backgroundColor:index%2?c.surfaceStrong:c.backgroundSelected}}/>}
 </View>;
}
