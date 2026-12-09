import {useOTAStartupUpdate} from '@/hooks/useOTAStartupUpdate';
import {useEffect} from 'react';
import {Slot} from 'expo-router';
import {View,Text,Pressable,ActivityIndicator} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {useNotes} from '@/store/useNotes';
import {useColors} from '@/hooks/use-colors';
import {useFonts,Poppins_400Regular,Poppins_500Medium,Poppins_600SemiBold,Poppins_700Bold,Poppins_800ExtraBold} from '@expo-google-fonts/poppins';
export default function Root(){const status=useNotes(s=>s.status),hydrate=useNotes(s=>s.hydrate),c=useColors();const update=useOTAStartupUpdate(status==='ready');useFonts({Poppins_400Regular,Poppins_500Medium,Poppins_600SemiBold,Poppins_700Bold,Poppins_800ExtraBold});useEffect(()=>{void hydrate();},[hydrate]);return <GestureHandlerRootView style={{flex:1,backgroundColor:c.background}}><SafeAreaProvider><StatusBar style="auto"/>{status==='ready'&&!update.settled?<View style={{flex:1,justifyContent:'center',alignItems:'center',gap:16}}><ActivityIndicator color={c.accent}/><Text style={{color:c.text}}>Update: {update.phase}</Text>{update.phase==='error'&&<Pressable onPress={update.retry}><Text style={{color:c.accent}}>Retry update</Text></Pressable>}<Pressable onPress={update.continueToApp}><Text style={{color:c.accent}}>Continue to app</Text></Pressable></View>:status==='ready'?<Slot/>:<View style={{flex:1,alignItems:'center',justifyContent:'center'}}>{status==='loading'?<ActivityIndicator color={c.accent}/>:<Pressable onPress={()=>void hydrate()}><Text style={{color:c.text}}>Storage unavailable. Tap to retry.</Text></Pressable>}</View>}</SafeAreaProvider></GestureHandlerRootView>;}
