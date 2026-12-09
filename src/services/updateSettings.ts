import AsyncStorage from '@react-native-async-storage/async-storage';
const key='tndev.automatic-updates.v1';
export async function getAppSettings(){return {automaticUpdates:(await AsyncStorage.getItem(key))!=='false'};}
export async function setAutomaticUpdates(enabled:boolean){await AsyncStorage.setItem(key,String(enabled));}
