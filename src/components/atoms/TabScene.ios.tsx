import type {SafeAreaViewProps} from 'react-native-safe-area-context';
import {SafeAreaView} from 'react-native-screens/experimental';

// NativeTabs can extend its scene behind the floating tab bar. The native
// screen provider supplies the actual bar-aware insets, not a fixed height.
export function TabScene({edges:_,...props}:SafeAreaViewProps){
 return <SafeAreaView {...props} edges={{top:true,bottom:true,left:true,right:true}}/>;
}
