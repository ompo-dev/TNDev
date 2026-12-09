import {useState} from 'react';
import {View,ScrollView,Appearance,Platform,Linking,Image,Alert} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '@/components/atoms/AppText';
import {SettingsRow} from '@/components/molecules/SettingsRow';
import {Section,Divider,Chevron,PageSheet} from '@/components/organisms/settings/primitives';
import {UpdateSettings} from '@/components/organisms/UpdateSettings';
import {TopBar} from '@/components/molecules/Controls';
import {useColors} from '@/hooks/use-colors';
import {useNotes} from '@/store/useNotes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useEffect} from 'react';
const themes=[{value:'system',label:'System'},{value:'light',label:'Light'},{value:'dark',label:'Dark'}];
export function SettingsScreen(){
 const c=useColors(),notes=useNotes(s=>s.notes),folders=useNotes(s=>s.folders);
 const [theme,setTheme]=useState('system'),[sheet,setSheet]=useState<'appearance'|'privacy'|'updates'|'storage'|null>(null);
 useEffect(()=>{void AsyncStorage.getItem('tndev.theme').then(v=>{if(v&&themes.some(t=>t.value===v))setTheme(v);}).catch(()=>{});},[]);
 function change(value:string){if(!themes.some(t=>t.value===value))return;setTheme(value);Appearance.setColorScheme(value==='system'?'unspecified':value as 'light'|'dark');void AsyncStorage.setItem('tndev.theme',value).catch(()=>Alert.alert('Settings','Unable to save appearance preference'));}
 const text=(s:string)=> <AppText variant="secondary">{s}</AppText>;
 return <SafeAreaView edges={['top']} style={{flex:1,backgroundColor:c.background}}><TopBar title="Settings"/><ScrollView contentContainerStyle={{padding:16,gap:24,paddingBottom:30}} showsVerticalScrollIndicator={false}>
 <View style={{alignItems:'center',gap:6,paddingVertical:10}}><Image source={require('../../../assets/images/tndev/splash-icon.png')} style={{width:82,height:82}}/><AppText variant="heading">TNDev</AppText><AppText variant="secondary">Take Notes Dev</AppText></View>
 <Section label="Preferences"><SettingsRow icon="contrast" iconColor="#8B5CF6" title="Appearance" trailing={<><AppText variant="secondary">{themes.find(t=>t.value===theme)?.label}</AppText><Chevron/></>} onPress={()=>setSheet('appearance')}/><Divider/><SettingsRow icon="lock" iconColor="#2E9BFF" title="Privacy & security" trailing={<Chevron/>} onPress={()=>setSheet('privacy')}/></Section>
 <Section label="Data"><SettingsRow icon="folder" iconColor="#2E9BFF" title="Storage" subtitle={notes.length+' notes · '+folders.length+' folders'} trailing={<Chevron/>} onPress={()=>setSheet('storage')}/></Section>
 <Section label="Application"><SettingsRow icon="refresh" iconColor="#2E9BFF" title="Updates" trailing={<Chevron/>} onPress={()=>setSheet('updates')}/><Divider/><SettingsRow icon="externalLink" title="GitHub" trailing={<Chevron/>} onPress={()=>void Linking.openURL('https://github.com/ompo-dev/TNDev').catch(()=>Alert.alert('TNDev','Unable to open GitHub'))}/><Divider/><SettingsRow icon="info" title="Version" trailing={text('0.4.0')}/></Section>
 <AppText variant="secondary" style={{textAlign:'center'}}>Made for your thoughts.</AppText>
 </ScrollView>
 {sheet&&<PageSheet visible title={sheet==='appearance'?'Appearance':sheet==='privacy'?'Privacy & security':sheet==='storage'?'Storage':'Updates'} onClose={()=>setSheet(null)}><View style={{gap:20}}>
 {sheet==='appearance'&&<Section label="Theme">{themes.map((t,i)=><View key={t.value}>{i>0&&<Divider/>}<SettingsRow icon={t.value==='dark'?'moonStar':t.value==='light'?'contrast':'settings'} title={t.label} trailing={theme===t.value?text('✓'):undefined} onPress={()=>change(t.value)}/></View>)}</Section>}
 {sheet==='privacy'&&<><Section label="Protected notes"><SettingsRow icon="lock" title="Device authentication" subtitle="Face ID or device passcode on supported native builds"/><Divider/><SettingsRow icon="key" title="AES-GCM encryption" subtitle="Protected text is encrypted. Media is not encrypted."/></Section><Section label="Data privacy"><SettingsRow icon="cloudOff" title="Local only" subtitle="Notes are not sent to a server."/></Section></>}
 {sheet==='storage'&&<Section label="On this device"><SettingsRow icon="fileText" title="Notes" trailing={text(String(notes.length))}/><Divider/><SettingsRow icon="folder" title="Folders" trailing={text(String(folders.length))}/><Divider/><SettingsRow icon="info" title="Storage engine" trailing={text(Platform.OS==='web'?'Browser':'SQLite')}/></Section>}
 {sheet==='updates'&&<UpdateSettings/>}
 </View></PageSheet>}
 </SafeAreaView>;
}
