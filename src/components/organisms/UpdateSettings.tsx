import {useEffect,useRef,useState} from 'react';
import {View,TextInput,Switch,Platform,Alert} from 'react-native';
import * as Updates from 'expo-updates';
import {AppText} from '@/components/atoms/AppText';
import {PillAction} from '@/components/molecules/Controls';
import {useColors} from '@/hooks/use-colors';
import {getAppSettings,setAutomaticUpdates} from '@/services/updateSettings';
import {registerTemporaryOTAPointer} from '@/services/updates/temporaryOTA';
import {checkForOTAUpdateNow} from '@/hooks/useOTAUpdates';
export function UpdateSettings(){
 const c=useColors(),enabled=Platform.OS!=='web'&&!__DEV__&&Updates.isEnabled;
 const [auto,setAuto]=useState(true),[pointer,setPointer]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);const inFlight=useRef(false);
 useEffect(()=>{void getAppSettings().then(s=>setAuto(s.automaticUpdates)).catch(()=>{});},[]);
 async function action(importPointer:boolean){if(inFlight.current||!enabled)return;inFlight.current=true;setBusy(true);try{
  if(importPointer){const result=await registerTemporaryOTAPointer(pointer);setPointer('');setStatus(result.status);if(result.status==='restart-required')return;}
  const result=await checkForOTAUpdateNow('manual',()=>true,{onDownloading:()=>setStatus('Downloading…')},{pendingOnly:true});setStatus(result.status);if(result.status==='downloaded')Alert.alert('Update ready','Restart TNDev to apply the downloaded update.',[{text:'Later',style:'cancel'},{text:'Restart',onPress:()=>void Updates.reloadAsync()}]);
 }catch(e){setStatus(e instanceof Error?e.message:String(e));}finally{inFlight.current=false;setBusy(false);}}
 return <View style={{backgroundColor:c.surface,borderRadius:24,padding:18,gap:12}}><AppText variant="heading">Updates</AppText><AppText variant="secondary">{enabled?'Signed native OTA updates · runtime '+Updates.runtimeVersion:'Install a native build configured for signed OTA updates.'}</AppText>{enabled&&<><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><AppText>Automatic pending updates</AppText><Switch value={auto} onValueChange={v=>{void setAutomaticUpdates(v).then(()=>setAuto(v)).catch(()=>setStatus('Unable to save setting'));}}/></View><TextInput multiline accessibilityLabel="OTA pointer JSON" value={pointer} onChangeText={setPointer} placeholder="Paste private release pointer JSON" placeholderTextColor={c.textTertiary} style={{minHeight:62,color:c.text}}/><PillAction label="Import OTA pointer" disabled={busy||!pointer.trim()} onPress={()=>void action(true)}/><PillAction label="Check for updates" disabled={busy} onPress={()=>void action(false)}/></>}{!!status&&<AppText variant="secondary">{status==='restart-required'?'Close and reopen the app during the active OTA window.':status}</AppText>}</View>;
}
