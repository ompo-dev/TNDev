import {useRef,useState} from 'react';
import {Modal,View,StyleSheet,Pressable,useWindowDimensions,useColorScheme} from 'react-native';
import {AppIcon,type AppIconName} from '@/components/atoms/AppIcon';
import {AppText} from '@/components/atoms/AppText';
import {GlassSurface} from '@/components/atoms/GlassSurface';
import {NativeMenuButton} from './NativeMenuButton';
import {IconAction} from './Controls';
import {IOS_NATIVE_ENABLED,SwiftButton,SwiftHost,SwiftMenu,swiftLabelStyle,swiftTint,swiftFrame} from '@/components/onboarding/onboardingNative';
import {useColors} from '@/hooks/use-colors';
export type MenuAction={label:string;icon:AppIconName;symbol:string;onPress:()=>void;destructive?:boolean;disabled?:boolean};
export function ActionMenu({label='More actions',icon='ellipsis',symbol='ellipsis',items,disabled=false,embedded=false}:{label?:string;icon?:AppIconName;symbol?:string;items:MenuAction[];disabled?:boolean;embedded?:boolean}){
 const scheme=useColorScheme()==='dark'?'dark':'light';const c=useColors(),anchor=useRef<View>(null),{width,height}=useWindowDimensions();const [position,setPosition]=useState<{x:number;y:number}|null>(null);
 const menuItems=()=>items.filter(a=>!a.disabled).map(a=><SwiftButton key={a.label} label={a.label} systemImage={a.symbol} role={a.destructive?'destructive':undefined} onPress={a.onPress}/>);
 // Openfy embedded SwiftUI menu recipe; a centered fixed slot avoids the host resizing the glass group.
 if(IOS_NATIVE_ENABLED&&embedded&&!disabled)return <View collapsable={false} style={{width:46,height:46,alignItems:'center',justifyContent:'center'}}><SwiftHost style={{width:40,height:40}} ignoreSafeArea="all" colorScheme={scheme}><SwiftMenu label={label} systemImage={symbol} modifiers={[swiftLabelStyle?.('iconOnly'),swiftTint?.(c.text),swiftFrame?.({width:40,height:40})].filter(Boolean)}>{menuItems()}</SwiftMenu></SwiftHost></View>;
 if(IOS_NATIVE_ENABLED&&!disabled&&!embedded)return <NativeMenuButton systemImage={symbol} label={label}>{menuItems()}</NativeMenuButton>;
 const menuWidth=Math.min(280,width-24);
 return <View ref={anchor} collapsable={false}><IconAction icon={icon} label={label} disabled={disabled} onPress={()=>anchor.current?.measureInWindow((x,y,w,h)=>setPosition({x:Math.max(12,Math.min(width-menuWidth-12,x+w-menuWidth)),y:Math.max(12,Math.min(height-items.length*52-24,y+h+6))}))}/><Modal transparent visible={!!position} onRequestClose={()=>setPosition(null)} animationType="fade"><View style={{flex:1}}><Pressable accessibilityLabel="Dismiss menu" onPress={()=>setPosition(null)} style={StyleSheet.absoluteFill}/>{position&&<GlassSurface style={{position:'absolute',left:position.x,top:position.y,width:menuWidth,borderRadius:26,paddingVertical:6,backgroundColor:c.surface}}>{items.map(a=><Pressable accessibilityRole="button" accessibilityLabel={a.label} key={a.label} disabled={a.disabled} onPress={()=>{setPosition(null);a.onPress();}} style={({pressed})=>({minHeight:52,flexDirection:'row',alignItems:'center',paddingHorizontal:20,gap:15,opacity:a.disabled?.35:pressed?.6:1})}><AppIcon name={a.icon} color={a.destructive?'#ef4444':c.text} size={22}/><AppText color={a.destructive?'#ef4444':c.text}>{a.label}</AppText></Pressable>)}</GlassSurface>}</View></Modal></View>;
}
