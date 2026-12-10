import {memo} from 'react';
import {View} from 'react-native';
import {Image} from 'expo-image';
import {useColors} from '@/hooks/use-colors';
import {resolveMediaUri} from '@/services/media';
import type {Attachment} from '@/domains/notes';
import type {DustRect} from '@/domains/mediaFragments';
// All tiles sample the same source rectangle, with no crop or downscale of
// the intact image. Only a touched tile becomes a smaller moving dust speck.
export const MediaDust=memo(function MediaDust({attachment,rect,scale=1}:{attachment?:Attachment;rect:DustRect;scale?:number}){
 const c=useColors(),w=rect.width*scale,h=rect.height*scale;
 const audio=attachment?.kind==='audio';
 // Existing AttachmentView's 34-bar playback representation, not decoded audio.
 return <View pointerEvents="none" style={{width:w,height:h,overflow:'hidden',borderRadius:scale<1?Math.min(1,w/2):0,backgroundColor:attachment?.kind==='image'?'transparent':audio?c.textTertiary:c.backgroundElement}}>
 {attachment?.kind==='image'&&<Image source={resolveMediaUri(attachment.uri)} cachePolicy="none" contentFit="cover" style={{position:'absolute',left:-rect.x*scale,top:-rect.y*scale,width:rect.fullWidth*scale,height:rect.fullHeight*scale}}/>}
 </View>;
});
