import {useState} from 'react';
import {Platform,View} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {PillAction} from './Controls';
export function ReminderPicker({date,setDate}:{date:Date;setDate:(d:Date)=>void}){const [mode,setMode]=useState<'date'|'time'|null>(null);if(Platform.OS==='ios')return <View style={{gap:6,flexDirection:'row',alignItems:'center'}}><DateTimePicker value={date} mode="date" display="compact" minimumDate={new Date()} onChange={(_,d)=>d&&setDate(d)}/><DateTimePicker value={date} mode="time" display="compact" onChange={(_,d)=>d&&setDate(d)}/></View>;return <View style={{gap:8}}><PillAction label={date.toLocaleDateString()} onPress={()=>setMode('date')}/><PillAction label={date.toLocaleTimeString()} onPress={()=>setMode('time')}/>{mode&&<DateTimePicker value={date} mode={mode} minimumDate={mode==='date'?new Date():undefined} onChange={(_,d)=>{setMode(null);if(d)setDate(d);}}/>}</View>;}
