import {useState,useRef} from 'react';
import {View,FlatList,TextInput,Alert,Keyboard,Platform} from 'react-native';
import {SafeAreaView,useSafeAreaInsets} from 'react-native-safe-area-context';
import {DayScrollFrame} from '@/components/organisms/DayScrollFrame';
import {DateNav} from '@/components/molecules/DateNav';
import {todayISO,addDays,dateISO} from '@/core/date';
import Animated,{useAnimatedKeyboard,useAnimatedStyle,useDerivedValue} from 'react-native-reanimated';
import {Spacing} from '@/constants/theme';
import {randomUUID} from 'expo-crypto';
import {useNotes} from '@/store/useNotes';
import {newNote,visibleNotes,type Note,type Attachment} from '@/domains/notes';
import {useColors} from '@/hooks/use-colors';
import {AppText} from '@/components/atoms/AppText';
import {AppIcon} from '@/components/atoms/AppIcon';
import {LoggedPressable} from '@/components/atoms/Logged';
import {GlassGroup,IconAction} from '@/components/molecules/Controls';
import {ActionMenu} from '@/components/molecules/ActionMenu';
import {DockActionButton} from '@/components/molecules/NativeMenuButton';
import {NoteCard} from '@/components/molecules/NoteCard';
import {openSettingsModal} from '@/components/gym/useSettingsModal';
import {NoteEditor} from '@/components/organisms/NoteEditor';
import {FoldersScreen} from './FoldersScreen';
import {pickMedia} from '@/services/media';
export function FeedScreen(){
 const c=useColors(),notes=useNotes(s=>s.notes),folders=useNotes(s=>s.folders),put=useNotes(s=>s.putNote);
 const [day,setDay]=useState(todayISO),[text,setText]=useState(''),[edit,setEdit]=useState<{note:Note;isNew:boolean;startRecording?:boolean}|null>(null),[folderView,setFolderView]=useState<{id:string|null}|null>(null),[filter,setFilter]=useState<'all'|'pinned'|'reminders'>('all'),[searching,setSearching]=useState(false),[query,setQuery]=useState('');
 const busy=useRef(false),[saving,setSaving]=useState(false);
 const sorted=visibleNotes(notes,searching?query:'').filter(n=>(searching||(n.day??dateISO(new Date(n.createdAt)))===day)&&(filter==='all'||(filter==='pinned'?n.pinned:!!n.reminderAt)));
 const rootFolders=folders.filter(f=>f.parentId===null&&(!searching||f.name.toLowerCase().includes(query.toLowerCase())));
 const open=(note:Note)=>{Keyboard.dismiss();setEdit({note,isNew:false});};
 const draftNote=(prefix='',attachments:Attachment[]=[])=>{const note=newNote(randomUUID());return {...note,day,text:text+prefix,attachments};};
 const create=(prefix='',startRecording=false,attachments:Attachment[]=[])=>{Keyboard.dismiss();setEdit({note:draftNote(prefix,attachments),isNew:true,startRecording});};
 const insets=useSafeAreaInsets(),keyboard=useAnimatedKeyboard(),base=insets.bottom+Spacing.two;
 const kbProgress=useDerivedValue(()=>Math.min(Math.max(keyboard.height.value/100,0),1));
 const footerAnimStyle=useAnimatedStyle(()=>({transform:[{translateY:edit||folderView?0:-keyboard.height.value}],paddingBottom:base-kbProgress.value*insets.bottom}));
 async function quickSave(){if(busy.current||!text.trim())return;busy.current=true;setSaving(true);const value=text;try{await put(draftNote());setText(t=>t===value?'':t);Keyboard.dismiss();}catch(e){Alert.alert('Unable to save',String(e));}finally{busy.current=false;setSaving(false);}}
 async function addMedia(camera:boolean){if(busy.current)return;busy.current=true;setSaving(true);try{Keyboard.dismiss();const attachments=await pickMedia(camera);if(attachments.length)create('',false,attachments);}catch(e){Alert.alert('Media unavailable',String(e));}finally{busy.current=false;setSaving(false);}}
 if(folderView)return <FoldersScreen initialFolderId={folderView.id} onExit={()=>setFolderView(null)}/>;
 if(edit)return <SafeAreaView edges={['top','left','right','bottom']} style={{flex:1,backgroundColor:c.background}}><NoteEditor initial={edit.note} isNew={edit.isNew} startRecording={edit.startRecording} onClose={()=>{setEdit(null);if(edit.isNew)setText('');}}/></SafeAreaView>;
 return <DayScrollFrame bottomEdgeHeight={base} header={<View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingBottom:12}}><ActionMenu label="Feed filters" icon="sliders" symbol="line.3.horizontal.decrease" items={[{label:'All notes',icon:'tray',symbol:'tray',onPress:()=>setFilter('all')},{label:'Pinned notes',icon:'pin',symbol:'pin',onPress:()=>setFilter('pinned')},{label:'Reminders',icon:'bell',symbol:'bell',onPress:()=>setFilter('reminders')}]}/><DateNav date={day} canNext={day<todayISO()} onPrev={()=>setDay(d=>addDays(d,-1))} onNext={()=>setDay(d=>addDays(d,1))} onToday={()=>setDay(todayISO())}/><DockActionButton systemImage="gearshape" icon="settings" size={46} label="Settings" tint={c.text} onPress={openSettingsModal}/></View>} footer={<Animated.View style={footerAnimStyle}>
 <View style={{alignItems:'flex-end',paddingHorizontal:16,marginBottom:8}}>{searching?<GlassGroup style={{width:'100%',paddingHorizontal:10}}><AppIcon name="search"/><TextInput autoFocus accessibilityLabel="Search notes" value={query} onChangeText={setQuery} placeholder="Search notes" placeholderTextColor={c.textTertiary} style={{flex:1,color:c.text,fontSize:17,minHeight:46,paddingHorizontal:8}}/><IconAction icon="x" label="Close search" onPress={()=>{setSearching(false);setQuery('');Keyboard.dismiss();}}/></GlassGroup>:<DockActionButton systemImage="magnifyingglass" icon="search" label="Search" tint={c.text} size={46} onPress={()=>setSearching(true)}/>}</View>
 <View testID="feed-composer"><GlassGroup style={{marginHorizontal:16,marginBottom:8,borderRadius:29,flexDirection:'column',alignItems:'stretch',paddingHorizontal:8,paddingVertical:8}}><TextInput multiline accessibilityLabel="Quick note" value={text} onChangeText={setText} placeholder="What's on your mind?" placeholderTextColor={c.textTertiary} style={{minHeight:42,maxHeight:110,fontSize:18,color:c.text,paddingHorizontal:6,paddingVertical:6}}/><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><IconAction icon="expand" label="Expand editor" onPress={()=>create()}/><IconAction icon="checklist" label="Create checklist" onPress={()=>create('\n- [ ] ')}/><IconAction icon="folder" label="Folders" onPress={()=>{Keyboard.dismiss();setFolderView({id:null});}}/><IconAction icon="camera" label="Camera" disabled={saving||Platform.OS==='web'} onPress={()=>void addMedia(true)}/><IconAction icon="images" label="Photos" disabled={saving} onPress={()=>void addMedia(false)}/><View style={{backgroundColor:c.accent,borderRadius:999}}><IconAction icon={text.trim()?'check':'mic'} label={text.trim()?'Save note':'Open voice note editor'} color="#fff" disabled={saving} onPress={()=>text.trim()?void quickSave():create('',Platform.OS!=='web')}/></View></View></GlassGroup></View></Animated.View>}>{({top,bottom})=><FlatList style={{flex:1}} data={sorted} keyExtractor={n=>n.id} contentContainerStyle={{padding:16,paddingTop:top+16,paddingBottom:bottom+16,gap:14,flexGrow:1}} keyboardShouldPersistTaps="handled" automaticallyAdjustContentInsets={false} contentInsetAdjustmentBehavior="never" ListHeaderComponent={rootFolders.length?<View style={{gap:10,marginBottom:8}}>{rootFolders.map(f=><LoggedPressable key={f.id} accessibilityRole="button" accessibilityLabel={'Open folder '+f.name} onPress={()=>{Keyboard.dismiss();setFolderView({id:f.id});}} style={{backgroundColor:c.surface,borderRadius:22,padding:16,flexDirection:'row',alignItems:'center',gap:12}}><AppIcon name={f.icon??(f.vault?'lock':'folder')} color={f.color??c.accent} size={26}/><AppText style={{flex:1,fontWeight:'600'}}>{f.name}</AppText>{f.vault&&<AppIcon name="lock" size={16}/>}<AppIcon name="chevronRight" size={18}/></LoggedPressable>)}</View>:null} renderItem={({item})=><NoteCard note={item} onPress={()=>open(item)}/>} ListEmptyComponent={<View style={{flex:1,justifyContent:'center',alignItems:'center',gap:10}}><AppText color={c.textSecondary}>{searching?'No matching notes':'Something to come back to.'}</AppText><AppText variant="secondary">{searching?'Try another search.':'Your notes for this day will appear here.'}</AppText></View>}/>}</DayScrollFrame>;
}
