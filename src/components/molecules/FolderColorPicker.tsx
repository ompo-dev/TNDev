import {useState} from 'react';
import {View,TextInput} from 'react-native';
import {GlassGroup,IconAction} from './Controls';
import {LoggedPressable} from '@/components/atoms/Logged';
import {folderColors} from '@/domains/folderAppearance';
import {useColors} from '@/hooks/use-colors';
export function FolderColorPicker({color,onColor}:{color:string;onColor:(value:string)=>void}){
 const [open,setOpen]=useState(false),[hex,setHex]=useState(color),c=useColors();
 return <View style={{alignItems:'flex-end',gap:8}}><GlassGroup><IconAction icon="circleDot" color={color} label="Choose folder color" onPress={()=>{setHex(color);setOpen(v=>!v);}}/></GlassGroup>{open&&<View style={{gap:10,maxWidth:280,padding:10,borderRadius:16,backgroundColor:c.backgroundElement}}><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{folderColors.map(v=><LoggedPressable key={v} accessibilityRole="button" accessibilityLabel={'Folder color '+v} onPress={()=>{onColor(v);setOpen(false);}} style={{width:30,height:30,borderRadius:15,backgroundColor:v}}/>)}</View><TextInput accessibilityLabel="Custom folder color" value={hex} onChangeText={v=>{setHex(v);if(/^#[0-9a-f]{6}$/i.test(v))onColor(v);}} autoCapitalize="none" maxLength={7} style={{color:c.text,fontSize:16,padding:8}}/></View>}</View>;
}
