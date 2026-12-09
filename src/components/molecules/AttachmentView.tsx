import {useRef} from 'react';
import {View,StyleSheet,Pressable} from 'react-native';
import {Image} from 'expo-image';
import {useAudioPlayer,useAudioPlayerStatus} from 'expo-audio';
import {useVideoPlayer,VideoView} from 'expo-video';
import {AppText} from '@/components/atoms/AppText';
import {AppIcon} from '@/components/atoms/AppIcon';
import {GlassGroup,IconAction} from './Controls';
import {useColors} from '@/hooks/use-colors';
import {resolveMediaUri} from '@/services/media';
import type {Attachment} from '@/domains/notes';
function Audio({item}:{item:Attachment}){const width=useRef(0);const player=useAudioPlayer(resolveMediaUri(item.uri));const status=useAudioPlayerStatus(player);const c=useColors();const ratio=status.duration?Math.min(1,status.currentTime/status.duration):0;return <View style={{flexDirection:'row',alignItems:'center',gap:9}}><GlassGroup><IconAction icon={status.playing?'pause':'play'} label={status.playing?'Pause audio':'Play audio'} onPress={()=>{if(status.playing)player.pause();else {if(status.didJustFinish)void player.seekTo(0);player.play();}}}/></GlassGroup><Pressable accessibilityRole="adjustable" accessibilityLabel="Playback progress" accessibilityValue={{min:0,max:100,now:Math.round(ratio*100)}} onLayout={e=>{width.current=e.nativeEvent.layout.width;}} onPress={e=>{if(status.duration&&width.current)void player.seekTo(Math.max(0,Math.min(1,e.nativeEvent.locationX/width.current))*status.duration);}} style={{flex:1,flexDirection:'row',gap:3,alignItems:'center'}}>{Array.from({length:34},(_,i)=><View key={i} style={{flex:1,height:19,borderRadius:3,backgroundColor:i/34<ratio?c.accent:c.textTertiary,opacity:.65}}/>)}</Pressable><AppText variant="secondary">{Math.floor(status.currentTime/60)}:{String(Math.floor(status.currentTime%60)).padStart(2,'0')}</AppText></View>;}
function Video({item}:{item:Attachment}){const player=useVideoPlayer(resolveMediaUri(item.uri));return <VideoView player={player} style={styles.image} nativeControls contentFit="contain"/>;}
export function AttachmentView({item,interactive=true}:{item:Attachment;interactive?:boolean}){if(item.kind==='image')return <Image cachePolicy="none" source={resolveMediaUri(item.uri)} accessibilityLabel="Photo attachment" style={styles.image} contentFit="cover"/>;if(item.kind==='audio')return interactive?<Audio item={item}/>:<View style={{flexDirection:'row',gap:8,alignItems:'center'}}><AppIcon name="mic"/><AppText>Audio recording</AppText></View>;return interactive?<Video item={item}/>:<View style={{flexDirection:'row',gap:8}}><AppIcon name="video"/><AppText>Video</AppText></View>;}
const styles=StyleSheet.create({image:{width:'100%',aspectRatio:1.45,borderRadius:22,backgroundColor:'#181818'}});
