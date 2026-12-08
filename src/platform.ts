// Petits services natifs (Capacitor) avec repli web.
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { useSettings } from './state/settings';

export const isNative = Capacitor.isNativePlatform();

export function haptic(kind: 'light' | 'medium' | 'heavy' = 'light') {
  // Vibrations : réglage à part, éteint par défaut.
  if (!useSettings.getState().haptics) return;
  const style = kind === 'heavy' ? ImpactStyle.Heavy : kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light;
  if (isNative) Haptics.impact({ style }).catch(() => undefined);
  else navigator.vibrate?.(kind === 'heavy' ? 40 : 12);
}
