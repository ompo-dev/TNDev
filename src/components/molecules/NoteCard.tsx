import {View,StyleSheet} from 'react-native';
import {AppText} from '@/components/atoms/AppText';
import {AppIcon} from '@/components/atoms/AppIcon';
import {LoggedPressable} from '@/components/atoms/Logged';
import {Markdown} from './Markdown';
import {AttachmentView} from './AttachmentView';
import {useColors} from '@/hooks/use-colors';
import type {Note} from '@/domains/notes';
import {withoutAttachmentBlocks} from '@/domains/editorMedia';
export function NoteCard({note,onPress,compact=false}:{note:Note;onPress:()=>void;compact?:boolean}){const c=useColors(),preview=withoutAttachmentBlocks(note.text);return <LoggedPressable accessibilityRole="button" accessibilityLabel={note.sealed?'Protected note':'Open note'} onPress={onPress} style={[styles.card,{backgroundColor:c.surface}]}><View style={{flexDirection:'row',alignItems:'center',gap:7}}>{note.sealed&&<AppIcon name="lock" color={c.textSecondary}/>}<View style={{flex:1,minWidth:0}}>{!note.sealed&&note.title?<AppText numberOfLines={1} style={{fontWeight:'700',fontSize:18}}>{note.title}</AppText>:note.sealed||!preview.trim()?<AppText numberOfLines={2} style={{fontSize:18,lineHeight:25}}>{note.sealed?'Protected note':'Attachment'}</AppText>:<Markdown text={preview} fontSize={18} compact/>}</View>{note.pinned&&<AppIcon name="pin" color="#efab50"/>}<AppIcon name="chevronRight" color={c.textTertiary}/></View>{!compact&&!note.sealed&&note.attachments.slice(0,2).map(a=><AttachmentView key={a.id} item={a} interactive={false}/>)}<View style={{flexDirection:'row',gap:8,alignItems:'center'}}>{note.reminderAt&&<AppIcon name="bell" color={note.reminderAt<Date.now()?'#e76670':c.textTertiary} size={14}/>}<AppText color={c.textTertiary} style={{fontSize:13,lineHeight:18}}>{new Date(note.createdAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}{note.attachments.length?'  ·  '+note.attachments.length+' attachments':''}</AppText></View></LoggedPressable>;}
const styles=StyleSheet.create({card:{padding:15,borderRadius:22,gap:11}});
