import {View,useColorScheme} from 'react-native';
import {Host,ColorPicker} from '@expo/ui/swift-ui';
import {labelsHidden,frame} from '@expo/ui/swift-ui/modifiers';
export function FolderColorPicker({color,onColor}:{color:string;onColor:(value:string)=>void}){
 const scheme=useColorScheme()==='dark'?'dark':'light';
 return <View style={{width:46,height:46,alignItems:'center',justifyContent:'center'}}><Host ignoreSafeArea="all" colorScheme={scheme} style={{width:40,height:40}}><ColorPicker label="Folder color" selection={color} supportsOpacity={false} onSelectionChange={v=>{if(/^#[0-9a-f]{6}$/i.test(v))onColor(v);}} modifiers={[labelsHidden(),frame({width:40,height:40})]}/></Host></View>;
}
