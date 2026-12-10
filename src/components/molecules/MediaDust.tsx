import {memo} from 'react';
import {View} from 'react-native';
import {useColors} from '@/hooks/use-colors';
import type {Attachment} from '@/domains/notes';
import type {DustRect} from '@/domains/mediaFragments';
// Lightweight particles for the authenticated restoration animation. The full
// original media mounts only after the animation, never once per particle.
export const MediaDust=memo(function MediaDust({attachment,rect,scale=1,color}:{attachment?:Attachment;rect:DustRect;scale?:number;color?:string}){
 const c=useColors(),w=rect.width*scale,h=rect.height*scale;
 const audio=attachment?.kind==='audio';
 // Existing AttachmentView's 34-bar playback representation, not decoded audio.
 return <View pointerEvents="none" style={{width:w,height:h,overflow:'hidden',borderRadius:scale<1?Math.min(1,w/2):0,backgroundColor:color??(audio?c.textTertiary:c.textSecondary)}}>
 </View>;
});
