import type {ReactNode} from 'react';
import {View,StyleSheet,type ViewStyle} from 'react-native';
import {GlassSurface} from '@/components/atoms/GlassSurface';
import {LoggedPressable} from '@/components/atoms/Logged';
import {AppIcon,type AppIconName} from '@/components/atoms/AppIcon';
import {AppText} from '@/components/atoms/AppText';
import {useColors} from '@/hooks/use-colors';
export function GlassGroup({children,style}:{children:ReactNode;style?:ViewStyle}){return <GlassSurface style={[styles.group,style]}>{children}</GlassSurface>;}
export function IconAction({icon,label,onPress,color,disabled=false}:{icon:AppIconName;label:string;onPress:()=>void;color?:string;disabled?:boolean}){const c=useColors();return <LoggedPressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={[styles.action,disabled&&{opacity:.4}]}><AppIcon name={icon} color={color??c.text} size={24}/></LoggedPressable>;}
export function PillAction({label,onPress,disabled=false}:{label:string;onPress:()=>void;disabled?:boolean}){return <LoggedPressable accessibilityRole="button" diagnosticLabel="pill action" accessibilityLabel={label} onPress={onPress} disabled={disabled}><GlassGroup style={{paddingHorizontal:16,height:46,opacity:disabled?.5:1}}><AppText style={{fontSize:17}}>{label}</AppText></GlassGroup></LoggedPressable>;}
export function TopBar({title,leading,trailing}:{title:string;leading?:ReactNode;trailing?:ReactNode}){return <View style={styles.header}><View style={styles.side}>{leading}</View><AppText numberOfLines={1} style={{fontSize:19,fontWeight:'700',textAlign:'center',flex:1}}>{title}</AppText><View style={[styles.side,{alignItems:'flex-end'}]}>{trailing}</View></View>;}
const styles=StyleSheet.create({group:{borderRadius:999,minHeight:46,flexDirection:'row',alignItems:'center',justifyContent:'center',overflow:'hidden'},action:{width:46,height:46,alignItems:'center',justifyContent:'center'},header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:57,paddingHorizontal:16},side:{width:100,alignItems:'flex-start'}});
