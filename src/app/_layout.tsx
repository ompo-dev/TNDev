import {useEffect} from 'react';
import {Slot,ThemeProvider,DarkTheme,DefaultTheme} from 'expo-router';
import {View,Appearance,useColorScheme} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SplashScreen from 'expo-splash-screen';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {useNotes} from '@/store/useNotes';
import {purgeRevealedMedia,finishVaultCleanup} from '@/services/vaultMedia';
import {useColors} from '@/hooks/use-colors';
import {useOTAStartupUpdate} from '@/hooks/useOTAStartupUpdate';
import {AppUpdateScreen} from '@/components/organisms/AppUpdateScreen';
import {SettingsModalHost} from '@/components/Settings/SettingsModalHost';
import {useFonts,Poppins_400Regular,Poppins_500Medium,Poppins_600SemiBold,Poppins_700Bold,Poppins_800ExtraBold} from '@expo-google-fonts/poppins';
void SplashScreen.preventAutoHideAsync().catch(()=>{});
export default function Root(){
 const status=useNotes(s=>s.status),hydrate=useNotes(s=>s.hydrate),c=useColors();
 const dark=useColorScheme()==='dark';const baseTheme=dark?DarkTheme:DefaultTheme;const theme={...baseTheme,colors:{...baseTheme.colors,background:c.background,card:c.background,text:c.text,border:c.border,primary:c.accent}};
 const update=useOTAStartupUpdate(status==='ready');
 useFonts({Poppins_400Regular,Poppins_500Medium,Poppins_600SemiBold,Poppins_700Bold,Poppins_800ExtraBold});
 useEffect(()=>{void AsyncStorage.getItem('tndev.theme').then(v=>{if(v==='light'||v==='dark')Appearance.setColorScheme?.(v);else if(v==='system')Appearance.setColorScheme?.('unspecified');}).catch(()=>{});try{purgeRevealedMedia();}catch{}void hydrate().then(()=>finishVaultCleanup(useNotes.getState().notes)).catch(()=>{});},[hydrate]);
 return <GestureHandlerRootView style={{flex:1,backgroundColor:c.background}}><SafeAreaProvider><ThemeProvider value={theme}><StatusBar style={dark?'light':'dark'}/><View style={{flex:1,backgroundColor:c.background}} onLayout={()=>void SplashScreen.hideAsync().catch(()=>{})}>
 {status==='error'?<AppUpdateScreen phase="storage-error" onRetry={()=>void hydrate()}/>:status==='loading'?<AppUpdateScreen phase="loading"/>:!update.settled?<AppUpdateScreen phase={update.phase==='idle'?'loading':update.phase} progress={update.downloadProgress} onRetry={update.retry} onContinue={update.continueToApp}/>:<><Slot/><SettingsModalHost/></>}
 </View></ThemeProvider></SafeAreaProvider></GestureHandlerRootView>;
}
