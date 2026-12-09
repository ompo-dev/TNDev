import {useEffect,useRef,useState} from 'react';
import {View,TextInput,Switch,Platform,Modal} from 'react-native';
import * as Updates from 'expo-updates';
import {AppUpdateScreen} from './AppUpdateScreen';
import type {AppUpdatePhase} from '@/hooks/useOTAStartupUpdate';
import {SettingsRow} from '@/components/molecules/SettingsRow';
import {Section,Divider,Toggle,Chevron} from './settings/primitives';
import {AppText} from '@/components/atoms/AppText';
import {PillAction} from '@/components/molecules/Controls';
import {useColors} from '@/hooks/use-colors';
import {getAppSettings,setAutomaticUpdates} from '@/services/updateSettings';
import {registerTemporaryOTAPointer} from '@/services/updates/temporaryOTA';
import {checkForOTAUpdateNow} from '@/hooks/useOTAUpdates';
export function UpdateSettings(){
 const c=useColors(),enabled=Platform.OS!=='web'&&!__DEV__&&Updates.isEnabled;
 const [auto,setAuto]=useState(true),[pointer,setPointer]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);const inFlight=useRef(false);const native=Updates.useUpdates();const [phase,setPhase]=useState<AppUpdatePhase|'ready'>('idle');const lastImport=useRef(false);
 useEffect(()=>{void getAppSettings().then(s=>setAuto(s.automaticUpdates)).catch(()=>{});},[]);
 async function action(importPointer:boolean){if(inFlight.current||!enabled)return;inFlight.current=true;lastImport.current=importPointer;setBusy(true);setPhase('checking');try{
  if(importPointer){const result=await registerTemporaryOTAPointer(pointer);setPointer('');setStatus(result.status);if(result.status==='restart-required'){setPhase('idle');return;}}
  const result=await checkForOTAUpdateNow('manual',()=>true,{onDownloading:()=>{setStatus('Downloading…');setPhase('downloading');}},{pendingOnly:true});setStatus(result.status);setPhase(result.status==='downloaded'?'ready':result.status==='error'||result.status==='download-failed'?'error':'idle');
 }catch(e){setStatus(e instanceof Error?e.message:String(e));setPhase('error');}finally{inFlight.current=false;setBusy(false);}}
 async function apply(){if(inFlight.current)return;inFlight.current=true;setPhase('applying');try{await Updates.reloadAsync();}catch(e){setStatus(String(e));setPhase('error');}finally{inFlight.current=false;}}
 const dismiss=()=>{if(!inFlight.current&&phase!=='applying')setPhase('idle');};
 return <View style={{gap:20}}><Section label="Software update"><SettingsRow icon="refresh" title="Update status" subtitle={enabled?'Signed native OTA updates · runtime '+Updates.runtimeVersion:'Install a native build configured for signed OTA updates.'}/>{enabled&&<><Divider/><SettingsRow icon="refresh" title="Automatic updates" trailing={<Toggle value={auto} label="Automatic updates" onValueChange={v=>{void setAutomaticUpdates(v).then(()=>setAuto(v)).catch(()=>setStatus('Unable to save setting'));}}/>}/><Divider/><SettingsRow icon="refresh" title="Check for updates" disabled={busy} trailing={<Chevron/>} onPress={()=>void action(false)}/></>}</Section>{enabled&&<Section label="Private release"><View style={{padding:16,gap:12}}><TextInput multiline accessibilityLabel="OTA pointer JSON" value={pointer} onChangeText={setPointer} placeholder="Paste private release pointer JSON" placeholderTextColor={c.textTertiary} style={{minHeight:62,color:c.text}}/><PillAction label="Import OTA pointer" disabled={busy||!pointer.trim()} onPress={()=>void action(true)}/></View></Section>}{!!status&&<AppText variant="secondary">{status==='restart-required'?'Close and reopen the app during the active OTA window.':status}</AppText>}<Modal visible={phase!=='idle'} animationType="fade" onRequestClose={dismiss}><View style={{flex:1,backgroundColor:c.background}}><AppUpdateScreen phase={phase} progress={native.isDownloading?native.downloadProgress:undefined} onContinue={busy?undefined:dismiss} onRetry={()=>void action(lastImport.current)} onApply={()=>void apply()}/></View></Modal></View>;
}
