import {useMemo,useEffect,useState} from 'react';
import {View} from 'react-native';
import {AppIcon} from '@/components/atoms/AppIcon';
import {useAudioPlayer,useAudioPlayerStatus} from 'expo-audio';
import {createNoise} from '@/services/noise';
import {maskSeed,shuffledIndices} from '@/domains/mediaMask';
import {useColors} from '@/hooks/use-colors';
import {GlassGroup,IconAction} from './Controls';
import {AppText} from '@/components/atoms/AppText';
import type {Attachment} from '@/domains/notes';
export function ShuffledPhoto({id}:{id:string}){
 const c=useColors();
 // No original photo or derivative is exposed before authentication.
 return <View accessibilityLabel="Protected image" style={{width:'100%',aspectRatio:1.45,borderRadius:22,backgroundColor:c.surface,alignItems:'center',justifyContent:'center'}}><AppIcon name="lock" color={c.textTertiary} size={28}/></View>;
}
export function NoiseAudio({id,interactive=true,mask,original}:{id:string;interactive?:boolean;mask?:boolean[];original?:Attachment}){const c=useColors();const [noise,setNoise]=useState<ReturnType<typeof createNoise>|null>(null);useEffect(()=>{if(!interactive)return;try{const n=createNoise();setNoise(n);return()=>n.dispose();}catch{}},[interactive]);const player=useAudioPlayer(noise?.uri??null);const status=useAudioPlayerStatus(player);useEffect(()=>{player.loop=true;return()=>{try{player.pause();}catch{}};},[player]);useEffect(()=>{if(!interactive)player.pause();},[interactive,player]);const peaks=useMemo(()=>shuffledIndices(68,maskSeed(id)).map(v=>.3+.7*v/67),[id]);return <View style={{height:46,flexDirection:'row',alignItems:'center',gap:9}}><GlassGroup><IconAction icon={status.playing?'pause':'play'} label={status.playing?'Stop white noise':'Play white noise'} disabled={!interactive||!noise} onPress={()=>status.playing?player.pause():player.play()}/></GlassGroup><View accessibilityLabel="White noise" style={{flex:1,flexDirection:'row',gap:1,alignItems:'center'}}>{peaks.map((v,i)=><View key={i} style={{flex:1,height:Math.max(3,(mask&&!mask[i]?(original?.waveform?.[i]??.35):v)*28),borderRadius:2,backgroundColor:mask&&!mask[i]?c.textTertiary:c.accent,opacity:.8}}/>)}</View><AppText variant="secondary">Noise</AppText></View>;}
