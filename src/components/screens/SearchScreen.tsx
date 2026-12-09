import {useState} from 'react';
import {View,TextInput,FlatList} from 'react-native';
import {TabScene} from '@/components/atoms/TabScene';
import {useNotes} from '@/store/useNotes';
import {visibleNotes,type Note} from '@/domains/notes';
import {useColors} from '@/hooks/use-colors';
import {GlassGroup,TopBar} from '@/components/molecules/Controls';
import {AppIcon} from '@/components/atoms/AppIcon';
import {AppText} from '@/components/atoms/AppText';
import {NoteCard} from '@/components/molecules/NoteCard';
import {NoteEditor} from '@/components/organisms/NoteEditor';
export function SearchScreen(){const c=useColors();const notes=useNotes(s=>s.notes);const [query,setQuery]=useState(''),[edit,setEdit]=useState<Note|null>(null);if(edit)return <TabScene style={{flex:1,backgroundColor:c.background}}><NoteEditor initial={edit} onClose={()=>setEdit(null)}/></TabScene>;return <TabScene style={{flex:1,backgroundColor:c.background}}><TopBar title="Search"/><View style={{margin:16}}><GlassGroup style={{paddingHorizontal:14,justifyContent:'flex-start',gap:8}}><AppIcon name="search"/><TextInput accessibilityLabel="Search notes" value={query} onChangeText={setQuery} placeholder="Search notes" placeholderTextColor={c.textTertiary} style={{flex:1,color:c.text,fontSize:17,minHeight:46}}/></GlassGroup></View><FlatList data={query.trim()?visibleNotes(notes,query):[]} keyExtractor={n=>n.id} contentContainerStyle={{padding:16,gap:12}} renderItem={({item})=><NoteCard note={item} onPress={()=>setEdit(item)}/>} ListEmptyComponent={<AppText variant="secondary" style={{textAlign:'center'}}>{query?'No results':'Search your notes'}</AppText>}/></TabScene>;}
