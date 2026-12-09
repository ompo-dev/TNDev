import {Tabs} from 'expo-router';
import {View,StyleSheet} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {GlassSurface} from '@/components/atoms/GlassSurface';
import {LoggedPressable} from '@/components/atoms/Logged';
import {AppText} from '@/components/atoms/AppText';
import {AppIcon,type AppIconName} from '@/components/atoms/AppIcon';
import {useColors} from '@/hooks/use-colors';
const meta:Record<string,[string,AppIconName]>={index:['Feed','tray'],folders:['Folders','folder'],settings:['Settings','settings'],search:['Search','search']};
export default function Layout(){const c=useColors();const insets=useSafeAreaInsets();return <Tabs screenOptions={{headerShown:false,sceneStyle:{backgroundColor:c.background}}} tabBar={({state,navigation})=><View style={[styles.wrap,{paddingBottom:insets.bottom+6}]}><GlassSurface style={styles.bar}>{state.routes.filter(r=>r.name!=='search').map(r=>{const i=state.routes.indexOf(r),selected=state.index===i;const [label,icon]=meta[r.name];return <LoggedPressable key={r.key} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected}} onPress={()=>navigation.navigate(r.name)} style={[styles.item,selected&&{backgroundColor:c.backgroundSelected}]}><AppIcon name={icon} size={24} color={selected?c.accent:c.text}/><AppText color={selected?c.accent:c.text} style={{fontSize:11,lineHeight:15}}>{label}</AppText></LoggedPressable>;})}</GlassSurface><GlassSurface style={styles.search}><LoggedPressable accessibilityLabel="Search" accessibilityRole="button" onPress={()=>navigation.navigate('search')} style={styles.search}><AppIcon name="search" size={28}/></LoggedPressable></GlassSurface></View>}><Tabs.Screen name="index"/><Tabs.Screen name="folders"/><Tabs.Screen name="settings"/><Tabs.Screen name="search"/></Tabs>;}
const styles=StyleSheet.create({wrap:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,gap:9,paddingTop:7},bar:{flex:1,flexDirection:'row',borderRadius:999,padding:4},item:{flex:1,alignItems:'center',justifyContent:'center',height:54,borderRadius:999,gap:2},search:{width:61,height:61,borderRadius:999,alignItems:'center',justifyContent:'center'}});
