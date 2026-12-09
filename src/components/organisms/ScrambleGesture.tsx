import {useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,PanResponder,useWindowDimensions} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';
import {useColors} from '@/hooks/use-colors';
import {PillAction,GlassGroup} from '@/components/molecules/Controls';
import {pushLetters,stepLetters,captureScramble,type Particle} from '@/domains/letterPhysics';
import type {ScramblePoint} from '@/domains/notes';

export function ScrambleGesture({text,fontSize,busy,onConfirm,onCancel}:{text:string;fontSize:number;busy:boolean;onConfirm:(layout:ScramblePoint[])=>void;onCancel:()=>void}){
 const c=useColors(),screen=useWindowDimensions(),reduced=useReducedMotion();
 const [size,setSize]=useState({width:Math.max(240,screen.width-40),height:Math.max(300,screen.height-340)});
 const letters=useMemo(()=>{let row=0,col=0;const max=Math.max(8,Math.floor(size.width/(fontSize*.62)));return Array.from(text).slice(0,240).flatMap(letter=>{if(letter==='\n'){row++;col=0;return [];}const x=col*fontSize*.62,y=row*fontSize*1.46;if(++col>=max){row++;col=0;}return [{letter,x:Math.min(x,size.width-fontSize),y:Math.min(y,size.height-fontSize),vx:0,vy:0,angle:0,spin:0}];});},[text,fontSize,size]);
 const particles=useRef<Particle[]>(letters),[frame,setFrame]=useState<Particle[]>(letters);const active=useRef(false),last=useRef({x:0,y:0}),raf=useRef<number|null>(null);
 useEffect(()=>{particles.current=letters;setFrame(letters);},[letters]);
 useEffect(()=>()=>{if(raf.current!==null)cancelAnimationFrame(raf.current);},[]);
 const tick=()=>{particles.current=stepLetters(particles.current,Math.max(0,size.width-fontSize),Math.max(0,size.height-fontSize));setFrame(particles.current);if(active.current||particles.current.some(p=>Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.spin)>.1)){raf.current=requestAnimationFrame(tick);}else raf.current=null;};
 const responder=PanResponder.create({onStartShouldSetPanResponder:()=>!busy,onMoveShouldSetPanResponder:()=>!busy,onPanResponderGrant:e=>{active.current=true;last.current={x:e.nativeEvent.locationX,y:e.nativeEvent.locationY};},onPanResponderMove:e=>{const x=e.nativeEvent.locationX,y=e.nativeEvent.locationY,dx=x-last.current.x,dy=y-last.current.y;last.current={x,y};particles.current=pushLetters(particles.current,x,y,dx,dy);if(reduced){particles.current=stepLetters(particles.current,size.width-fontSize,size.height-fontSize);setFrame(particles.current);}else if(raf.current===null)raf.current=requestAnimationFrame(tick);},onPanResponderRelease:()=>{active.current=false;},onPanResponderTerminate:()=>{active.current=false;}});
 return <View style={{gap:14,minHeight:size.height+100}}><View {...responder.panHandlers} onLayout={e=>{const {width,height}=e.nativeEvent.layout;if(Math.abs(width-size.width)>1||Math.abs(height-size.height)>1)setSize({width,height});}} accessibilityLabel="Swipe to scatter letters" style={{height:size.height,overflow:'hidden'}}><View pointerEvents="none" style={{flex:1}}>{frame.map((p,i)=><Text key={i} style={{position:'absolute',left:p.x,top:p.y,fontSize,color:c.text,transform:[{rotate:p.angle+'deg'}]}}>{letters[i]?.letter}</Text>)}</View></View><GlassGroup style={{padding:12,backgroundColor:'#c5a910'}}><Text style={{color:'#fff5ab',fontSize:16,flexShrink:1}}>Swipe the text until you’re happy with the result</Text></GlassGroup><View style={{flexDirection:'row',justifyContent:'center',gap:10}}><PillAction label="Cancel" disabled={busy} onPress={onCancel}/><PillAction label={busy?'Locking…':'Lock note'} disabled={busy} onPress={()=>onConfirm(captureScramble(particles.current,size.width-fontSize,size.height-fontSize))}/></View></View>;
}
