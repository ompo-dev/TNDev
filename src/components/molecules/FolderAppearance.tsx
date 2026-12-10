import {View} from 'react-native';
import {AppIcon} from '@/components/atoms/AppIcon';
import {AppText} from '@/components/atoms/AppText';
import {GlassGroup} from './Controls';
import {ActionMenu} from './ActionMenu';
import {FolderColorPicker} from './FolderColorPicker';
import {folderIcons} from '@/domains/folderAppearance';
import {useColors} from '@/hooks/use-colors';
const symbols=['folder','heart','star','bookmark','music.note','camera','calendar','house','globe','doc.text','lock'];
export function FolderAppearance({icon,color,onIcon,onColor}:{icon:typeof folderIcons[number];color:string;onIcon:(v:typeof folderIcons[number])=>void;onColor:(v:string)=>void}){
 const c=useColors();return <View style={{gap:12}}><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><AppText>Icon</AppText><GlassGroup><ActionMenu embedded icon={icon} symbol={symbols[folderIcons.indexOf(icon)]??'folder'} label="Choose folder icon" items={folderIcons.map((i,index)=>({label:i.charAt(0).toUpperCase()+i.slice(1),icon:i,symbol:symbols[index],onPress:()=>onIcon(i)}))}/></GlassGroup></View><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><AppText>Color</AppText><FolderColorPicker color={color} onColor={onColor}/></View><View style={{alignItems:'center'}}><AppIcon name={icon} color={color} size={36}/></View></View>;
}
