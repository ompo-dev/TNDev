import * as Notifications from 'expo-notifications';
import {Platform} from 'react-native';
Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:true,shouldSetBadge:false})});
export const remindersSupported=true;
export async function scheduleReminder(id:string,when:number){if(when<=Date.now())throw Error('Choose a future date');if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('notes',{name:'Notes',importance:Notifications.AndroidImportance.DEFAULT});const p=await Notifications.requestPermissionsAsync();if(!p.granted)throw Error('Notification permission denied');await Notifications.scheduleNotificationAsync({identifier:'tndev.'+id,content:{title:'TNDev reminder',body:'You have a note to revisit.'},trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:new Date(when),channelId:'notes'}});}
export async function cancelReminder(id:string){await Notifications.cancelScheduledNotificationAsync('tndev.'+id);}
