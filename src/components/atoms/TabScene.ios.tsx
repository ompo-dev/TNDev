import {SafeAreaView,type SafeAreaViewProps} from 'react-native-safe-area-context';
export function TabScene({edges:_,...props}:SafeAreaViewProps){return <SafeAreaView {...props} edges={['top','bottom','left','right']}/>;}
