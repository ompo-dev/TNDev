import {SafeAreaView,type SafeAreaViewProps} from 'react-native-safe-area-context';

// JS tabs already reserve their own bottom space, including the home indicator.
export function TabScene(props:SafeAreaViewProps){
 return <SafeAreaView {...props} edges={['top','bottom','left','right']}/>;
}
