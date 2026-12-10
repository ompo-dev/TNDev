import {useEffect,useRef,useState} from 'react';
import {View,StyleSheet,Alert} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {SettingsRow} from '@/components/molecules/SettingsRow';
import {Section,Divider,Toggle,Chevron,TINT} from './settings/primitives';
import {AppText} from '@/components/atoms/AppText';
import {getAppSettings,setAutomaticUpdates} from '@/services/updateSettings';
import {registerTemporaryOTAPointer} from '@/services/updates/temporaryOTA';
import {checkForOTAUpdateNow} from '@/hooks/useOTAUpdates';

export function UpdateSettings(){
 const [automaticUpdates,setAutomatic]=useState(true);
 const [checkingUpdate,setCheckingUpdate]=useState(false);
 const [updateStatus,setUpdateStatus]=useState('');
 const importBusy=useRef(false);
 useEffect(()=>{void getAppSettings().then(s=>setAutomatic(s.automaticUpdates)).catch(()=>{});},[]);
 const change=(value:boolean)=>void setAutomaticUpdates(value).then(()=>setAutomatic(value)).catch(()=>Alert.alert('TNDev','Unable to save update preference'));
  const checkForUpdates = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setUpdateStatus('Verificando…');
    const result = await checkForOTAUpdateNow();
    setCheckingUpdate(false);
    switch (result.status) {
      case 'disabled':
        setUpdateStatus('Disponível apenas no app instalado.');
        break;
      case 'window-inactive':
        setUpdateStatus('Nenhuma janela temporária de atualização do CI está ativa.');
        break;
      case 'pointer-inaccessible':
        setUpdateStatus('A release do GitHub não está acessível sem autenticação. Importe o ponteiro da release privada.');
        break;
      case 'restart-required':
        setUpdateStatus(
          `Servidor pronto até ${new Date(result.expiresAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}. Feche o app completamente e abra novamente.`
        );
        break;
      case 'up-to-date':
        setUpdateStatus('Você já está na versão mais recente.');
        break;
      case 'downloaded':
        setUpdateStatus(
          result.rollback
            ? 'Correção de versão pronta para o próximo início.'
            : 'Atualização pronta para o próximo início.'
        );
        break;
      case 'download-failed':
        setUpdateStatus('Atualização encontrada, mas não foi possível baixá-la.');
        break;
      case 'deferred':
        setUpdateStatus('A consulta foi adiada até o app voltar ao primeiro plano.');
        break;
      case 'not-applicable':
        setUpdateStatus(`Esta atualização não se aplica a esta versão (${result.reason}).`);
        break;
      case 'error':
        setUpdateStatus(
          `Falha na etapa ${result.stage}${result.code ? ` (${result.code})` : ''}. Consulte os logs. `
        );
        break;
    }
  };
 async function importPointer(){
  if(checkingUpdate||importBusy.current)return;
  importBusy.current=true;
  try{
   const value=await Clipboard.getStringAsync();
   const result=await registerTemporaryOTAPointer(value);
   if(result.status==='restart-required')setUpdateStatus('Servidor pronto até '+new Date(result.expiresAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'. Feche o app completamente e abra novamente.');
   else await checkForUpdates();
  }catch(e){setUpdateStatus(e instanceof Error?e.message:'Unable to import the private release pointer');}
  finally{importBusy.current=false;}
 }
 return <Section label="ATUALIZAÇÕES">
 <SettingsRow icon="refresh" iconColor={TINT.blue} title="Avisos de atualizacao do CI" subtitle="Detecta a janela temporária publicada pelo CI e avisa quando for preciso reabrir o app." trailing={<Toggle value={automaticUpdates} label="Avisos de atualizacao do CI" onValueChange={change}/>}/>
 <Divider/>
 <SettingsRow icon="refresh" iconColor={TINT.blue} title="Buscar atualização agora" disabled={checkingUpdate} trailing={checkingUpdate?<AppText variant="secondary">Aguarde</AppText>:<Chevron/>} onPress={()=>void checkForUpdates()}/>
 <Divider/>
 <SettingsRow icon="clipboard" iconColor={TINT.blue} title="Importar atualização privada" subtitle="Cole o ponteiro da release do GitHub" trailing={<Chevron/>} disabled={checkingUpdate} onPress={()=>void importPointer()}/>
 {!!updateStatus&&<View style={styles.status}><AppText variant="secondary">{updateStatus}</AppText></View>}
 </Section>;
}
const styles=StyleSheet.create({status:{paddingHorizontal:16,paddingVertical:12}});
