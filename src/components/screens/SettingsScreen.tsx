import {useEffect,useRef,useState} from 'react';
import {View,Appearance,Platform,Linking,Alert} from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {TabScene} from '@/components/atoms/TabScene';
import {AppText} from '@/components/atoms/AppText';
import {SettingsRow} from '@/components/molecules/SettingsRow';
import {Section,Divider,Chevron,PageSheet,OptionMenu,measureOptionAnchor,TINT} from '@/components/organisms/settings/primitives';
import {SheetFrame} from '@/components/organisms/SheetFrame';
import {UpdateSettings} from '@/components/organisms/UpdateSettings';
import {IOS_NATIVE_ENABLED} from '@/components/onboarding/onboardingNative';
import {useNotes} from '@/store/useNotes';
import type {AppModalAnchor} from '@/core/appModals';
const themes=[{value:'system',label:'System'},{value:'light',label:'Light'},{value:'dark',label:'Dark'}];
export function SettingsScreen(){
 const notes=useNotes(s=>s.notes),folders=useNotes(s=>s.folders);
 const [theme,setTheme]=useState('system'),[sheet,setSheet]=useState<'privacy'|'storage'|null>(null);
 const themeRowRef=useRef<View>(null);
 const [settingsOptionMenu,setSettingsOptionMenu]=useState(false);
 const [settingsOptionAnchor,setSettingsOptionAnchor]=useState<AppModalAnchor|null>(null);
 useEffect(()=>{void AsyncStorage.getItem('tndev.theme').then(v=>{if(v&&themes.some(t=>t.value===v))setTheme(v);}).catch(()=>{});},[]);
 function selectTheme(value:string){if(!themes.some(t=>t.value===value))return;setTheme(value);setSettingsOptionMenu(false);Appearance.setColorScheme?.(value==='system'?'unspecified':value as 'light'|'dark');void AsyncStorage.setItem('tndev.theme',value).catch(()=>Alert.alert('Settings','Unable to save appearance preference'));}
 const toggleThemeMenu=()=>{if(IOS_NATIVE_ENABLED)return;measureOptionAnchor(themeRowRef,anchor=>{setSettingsOptionAnchor(anchor);setSettingsOptionMenu(true);});};
 const text=(s:string)=> <AppText variant="secondary">{s}</AppText>;
 const nested=sheet&&<PageSheet visible title={sheet==='privacy'?'Privacy & security':'Storage'} onClose={()=>setSheet(null)}>
 {sheet==='privacy'?<><Section label="PROTECTED NOTES"><SettingsRow icon="lock" iconColor={TINT.blue} title="Device authentication" subtitle="Face ID or device passcode on supported native builds"/><Divider/><SettingsRow icon="key" iconColor={TINT.indigo} title="AES-GCM encryption" subtitle="Protected text is encrypted. Media is not encrypted."/></Section><Section label="DATA PRIVACY"><SettingsRow icon="cloudOff" iconColor={TINT.blue} title="Local only" subtitle="Notes are not sent to a server."/></Section></>:<Section label="ON THIS DEVICE"><SettingsRow icon="fileText" iconColor={TINT.blue} title="Notes" trailing={text(String(notes.length))}/><Divider/><SettingsRow icon="folder" iconColor={TINT.blue} title="Folders" trailing={text(String(folders.length))}/><Divider/><SettingsRow icon="info" title="Storage engine" trailing={text(Platform.OS==='web'?'Browser':'SQLite')}/></Section>}
 </PageSheet>;
 // Same root SheetFrame, SettingsRow, select and OptionMenu as GymNotes.
 // Embedded presentation is the sole navigation adaptation for the TNDev tab.
 return <TabScene style={{flex:1}}><SheetFrame visible embedded title="Settings" size="full" hideDefaultClose onClose={()=>{}} nested={nested} overlay={<OptionMenu visible={settingsOptionMenu} anchor={settingsOptionAnchor} selectedValue={theme} options={themes} onSelect={selectTheme} onClose={()=>setSettingsOptionMenu(false)}/>}>
 <Section label="APPEARANCE"><View ref={themeRowRef} collapsable={false}><SettingsRow icon="contrast" iconColor={TINT.indigo} title="Appearance" select={{value:theme,options:themes,onSelect:selectTheme}} onPress={toggleThemeMenu}/></View></Section>
 <UpdateSettings/>
 <Section label="PRIVACY & DATA"><SettingsRow icon="lock" iconColor={TINT.blue} title="Privacy & security" trailing={<Chevron/>} onPress={()=>setSheet('privacy')}/><Divider/><SettingsRow icon="folder" iconColor={TINT.blue} title="Storage" subtitle={notes.length+' notes · '+folders.length+' folders'} trailing={<Chevron/>} onPress={()=>setSheet('storage')}/></Section>
 <Section label="ABOUT"><SettingsRow title="TNDev" trailing={text(Constants.expoConfig?.version??'0.4.1')}/><Divider/><SettingsRow icon="externalLink" iconColor={TINT.blue} title="GitHub" subtitle="ompo-dev/TNDev" trailing={<Chevron/>} onPress={()=>void Linking.openURL('https://github.com/ompo-dev/TNDev').catch(()=>Alert.alert('TNDev','Unable to open GitHub'))}/><Divider/><SettingsRow icon="refresh" iconColor={TINT.indigo} title="Restore appearance defaults" trailing={<Chevron/>} onPress={()=>selectTheme('system')}/></Section>
 </SheetFrame></TabScene>;
}
