import {useEffect} from 'react';
import {Slot} from 'expo-router';
import {View,Appearance} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SplashScreen from 'expo-splash-screen';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {useNotes} from '@/store/useNotes';
import {useColors} from '@/hooks/use-colors';
import {useOTAStartupUpdate} from '@/hooks/useOTAStartupUpdate';
import {AppUpdateScreen} from '@/components/organisms/AppUpdateScreen';
import {useFonts,Poppins_400Regular,Poppins_500Medium,Poppins_600SemiBold,Poppins_700Bold,Poppins_800ExtraBold} from '@expo-google-fonts/poppins';
void SplashScreen.preventAutoHideAsync().catch(()=>{});
export default function Root(){
 const status=useNotes(s=>s.status),hydrate=useNotes(s=>s.hydrate),c=useColors();
 const update=useOTAStartupUpdate(status==='ready');
 useFonts({Poppins_400Regular,Poppins_500Medium,Poppins_600SemiBold,Poppins_700Bold,Poppins_800ExtraBold});
 useEffect(()=>{void AsyncStorage.getItem('tndev.theme').then(v=>{if(v==='light'||v==='dark')Appearance.setColorScheme(v);else if(v==='system')Appearance.setColorScheme('unspecified');}).catch(()=>{});void hydrate();},[hydrate]);
 return <GestureHandlerRootView style={{flex:1,backgroundColor:c.background}}><SafeAreaProvider><StatusBar style="auto"/><View style={{flex:1}} onLayout={()=>void SplashScreen.hideAsync().catch(()=>{})}>
 {status==='error'?<AppUpdateScreen phase="storage-error" onRetry={()=>void hydrate()}/>:status==='loading'?<AppUpdateScreen phase="loading"/>:!update.settled?<AppUpdateScreen phase={update.phase==='idle'?'loading':update.phase} progress={update.downloadProgress} onRetry={update.retry} onContinue={update.continueToApp}/>:<Slot/>}
 </View></SafeAreaProvider></GestureHandlerRootView>;
}
