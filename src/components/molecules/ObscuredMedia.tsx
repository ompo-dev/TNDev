import {useMemo,useEffect,useState} from 'react';
import {View} from 'react-native';
import Svg,{Defs,ClipPath,Rect,Image as SvgImage,Use,G} from 'react-native-svg';
import {useAudioPlayer,useAudioPlayerStatus} from 'expo-audio';
import {createNoise} from '@/services/noise';
import {resolveMediaUri} from '@/services/media';
import {maskSeed,shuffledIndices} from '@/domains/mediaMask';
import {useColors} from '@/hooks/use-colors';
import {GlassGroup,IconAction} from './Controls';
import {AppText} from '@/components/atoms/AppText';
import type {Attachment} from '@/domains/notes';
const COLS=12,ROWS=8,COUNT=COLS*ROWS;
export function ShuffledPhoto({id,item,revision=0}:{id:string;item?:Attachment;revision?:number}){
 const seed=maskSeed(id)+revision,c=useColors(),order=useMemo(()=>shuffledIndices(COUNT,seed),[seed]);const [width,setWidth]=useState(0);
 const h=width/1.45,cw=width/COLS,ch=h/ROWS,tag='photo'+maskSeed(id);
 return <View accessibilityLabel="Shuffled image" onLayout={e=>setWidth(e.nativeEvent.layout.width)} style={{width:'100%',aspectRatio:1.45,borderRadius:22,overflow:'hidden',backgroundColor:c.surface}}>
 {width>0&&<Svg width={width} height={h}><Defs>{item&&<SvgImage id={tag+'source'} href={resolveMediaUri(item.uri)} x={0} y={0} width={width} height={h} preserveAspectRatio="xMidYMid slice"/>}{item&&order.map((_,i)=><ClipPath key={i} id={tag+'clip'+i}><Rect x={i%COLS*cw} y={Math.floor(i/COLS)*ch} width={cw+.2} height={ch+.2}/></ClipPath>)}</Defs>{order.map((src,i)=>{const x=i%COLS*cw,y=Math.floor(i/COLS)*ch;return item?<G key={i} clipPath={'url(#'+tag+'clip'+i+')'}><Use href={'#'+tag+'source'} x={x-src%COLS*cw} y={y-Math.floor(src/COLS)*ch}/></G>:<Rect key={i} x={x} y={y} width={cw+.2} height={ch+.2} fill={'hsl('+((src*137+seed)%360)+', 20%, '+(18+src%48)+'%)'}/>;})}</Svg>}
 </View>;
}
export function NoiseAudio({id,interactive=true}:{id:string;interactive?:boolean}){const c=useColors();const [noise,setNoise]=useState<ReturnType<typeof createNoise>|null>(null);useEffect(()=>{if(!interactive)return;try{const n=createNoise();setNoise(n);return()=>n.dispose();}catch{}},[interactive]);const player=useAudioPlayer(noise?.uri??null);const status=useAudioPlayerStatus(player);useEffect(()=>{player.loop=true;return()=>{try{player.pause();}catch{}};},[player]);useEffect(()=>{if(!interactive)player.pause();},[interactive,player]);const peaks=useMemo(()=>shuffledIndices(68,maskSeed(id)).map(v=>.3+.7*v/67),[id]);return <View style={{height:46,flexDirection:'row',alignItems:'center',gap:9}}><GlassGroup><IconAction icon={status.playing?'pause':'play'} label={status.playing?'Stop white noise':'Play white noise'} disabled={!interactive||!noise} onPress={()=>status.playing?player.pause():player.play()}/></GlassGroup><View accessibilityLabel="White noise" style={{flex:1,flexDirection:'row',gap:1,alignItems:'center'}}>{peaks.map((v,i)=><View key={i} style={{flex:1,height:Math.max(3,v*28),borderRadius:2,backgroundColor:c.textTertiary,opacity:.8}}/>)}</View><AppText variant="secondary">Noise</AppText></View>;}
