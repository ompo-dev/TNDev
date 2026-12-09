import * as React from 'react';
import { ActivityIndicator, Animated, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppIcon } from '../atoms/AppIcon';
import { GlassSurface } from '../atoms/GlassSurface';
import { LoggedPressable } from '../atoms/Logged';
import {useColors} from '@/hooks/use-colors';
import type { AppUpdatePhase } from '../../hooks/useOTAStartupUpdate';

const copy = {
  loading: ['Opening TNDev', 'Loading your notes and folders.'],
  'storage-error': ['Storage unavailable', 'Your saved data has not been replaced. Try opening it again.'],
  ready: ['Update ready', 'Restart TNDev to apply the downloaded update.'],
  checking: ['Verificando atualiza\u00e7\u00e3o', 'Buscando a vers\u00e3o mais recente do TNDev.'],
  downloading: ['Baixando atualiza\u00e7\u00e3o', 'Preparando as novidades para voc\u00ea.'],
  applying: ['Aplicando atualiza\u00e7\u00e3o', 'O TNDev vai abrir novamente em instantes.'],
  error: ['N\u00e3o foi poss\u00edvel atualizar', 'Sua vers\u00e3o instalada continua dispon\u00edvel.'],
} as const;

export function AppUpdateScreen({ phase, progress, onContinue, onRetry, onApply }: {
  phase: AppUpdatePhase | 'loading' | 'storage-error' | 'ready';
  progress?: number;
  onContinue?: () => void;
  onRetry?: () => void;
  onApply?: () => void;
}) {
  const colors = useColors();
  const amount = typeof progress === 'number' && Number.isFinite(progress)
    ? Math.max(0, Math.min(1, progress)) : undefined;
  const animatedProgress = React.useRef(new Animated.Value(amount ?? 0)).current;
  React.useEffect(() => {
    const animation = Animated.timing(animatedProgress, {
      toValue: phase === 'applying' ? 1 : amount ?? 0,
      duration: 220,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [amount, phase, animatedProgress]);

  if (phase === 'idle') return null;
  const [title, subtitle] = copy[phase];
  const determinate = phase === 'applying' || (phase === 'downloading' && amount !== undefined);
  const percentage = amount === undefined ? undefined : Math.round(amount * 100);

  return (
    <SafeAreaView style={[styles.screen,{backgroundColor:colors.background}]} accessibilityViewIsModal>
      <ScrollView contentContainerStyle={styles.content} bounces={false}>
        <Image source={require('../../../assets/images/tndev/splash-icon.png')}
          style={styles.mark} resizeMode="contain" accessibilityLabel="TNDev" />
        <View style={styles.status} accessibilityLiveRegion="polite">
          <Text style={[styles.title,{color:colors.text}]}>{title}</Text>
          <Text style={[styles.subtitle,{color:colors.textSecondary}]}>{subtitle}</Text>
        </View>
        <View style={styles.progressArea}>
          {determinate ? (
            <View style={[styles.track,{backgroundColor:colors.backgroundElement}]} accessible accessibilityRole="progressbar"
              accessibilityLabel={'Progresso da atualiza\u00e7\u00e3o'}
              accessibilityValue={{ min: 0, max: 100, now: phase === 'applying' ? 100 : percentage }}>
              <Animated.View style={[styles.fill, { width: animatedProgress.interpolate({
                inputRange: [0, 1], outputRange: ['0%', '100%'],
              }) }]} />
            </View>
          ) : (phase === 'error'||phase === 'storage-error') ? (
            <AppIcon name="cloudOff" size={28} color={colors.textSecondary} />
          ) : phase === 'ready' ? <AppIcon name="check" color="#0098F7" size={28}/> : <ActivityIndicator color="#0098F7" size="small" accessibilityLabel={title} />}
          {phase === 'downloading' && percentage !== undefined
            ? <Text style={[styles.percentage,{color:colors.textSecondary}]}>{percentage}%</Text> : null}
        </View>
        <View style={styles.actions}>
          {(phase === 'error'||phase === 'storage-error') && onRetry ? (
            <LoggedPressable onPress={onRetry} accessibilityRole="button"
              accessibilityLabel="Tentar novamente">
              <GlassSurface glass="regular" isInteractive style={styles.retry}>
                <AppIcon name="refresh" size={20} />
                <Text style={[styles.actionText,{color:colors.text}]}>Tentar novamente</Text>
              </GlassSurface>
            </LoggedPressable>
          ) : null}
          {phase === 'ready' && onApply ? (
            <LoggedPressable onPress={onApply} accessibilityRole="button" accessibilityLabel="Restart TNDev">
              <GlassSurface glass="regular" isInteractive style={styles.retry}>
                <AppIcon name="refresh" size={20} /><Text style={[styles.actionText,{color:colors.text}]}>Restart TNDev</Text>
              </GlassSurface>
            </LoggedPressable>
          ) : null}
          {phase !== 'applying' && onContinue ? (
            <LoggedPressable onPress={onContinue} accessibilityRole="button"
              accessibilityLabel="Continuar no app" style={styles.continue}>
              <Text style={[styles.continueText,{color:colors.textSecondary}]}>Continuar no app</Text>
              <AppIcon name="chevronRight" size={18} color={colors.textSecondary} />
            </LoggedPressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
    backgroundColor: '#121212', zIndex: 1000 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 28, gap: 28 },
  mark: { width: 120, height: 120 },
  status: { width: '100%', maxWidth: 360, alignItems: 'center', gap: 10 },
  title: { color: '#FFFFFF', fontWeight: '600', fontSize: 22, textAlign: 'center' },
  subtitle: { color: '#B7BAC0',  fontSize: 15, lineHeight: 22, textAlign: 'center' },
  progressArea: { width: '100%', maxWidth: 280, minHeight: 44, alignItems: 'center', gap: 12 },
  track: { width: '100%', height: 5, backgroundColor: '#34363A', borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#0098F7', borderRadius: 3 },
  percentage: { color: '#B7BAC0', fontSize: 14, fontVariant: ['tabular-nums'] },
  actions: { alignItems: 'center', gap: 12, minHeight: 100, maxWidth: '100%' },
  retry: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    paddingHorizontal: 22, paddingVertical: 14, borderRadius: 28 },
  actionText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', flexShrink: 1 },
  continue: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  continueText: { color: '#B7BAC0', fontSize: 15, flexShrink: 1 },
});
