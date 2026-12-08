// Applique le thème (data-theme sur <html>) et la couleur des barres Android.
import { useEffect } from 'react';
import { useSettings } from '../state/settings';
import { isNative } from '../platform';

export function useTheme() {
  const theme = useSettings((s) => s.theme);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const light = theme === 'clair' || (theme === 'auto' && mq.matches);
      document.documentElement.dataset.theme = light ? 'light' : 'dark';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#eef2f7' : '#060a13');
      if (isNative) {
        import('@capacitor/status-bar').then(({ StatusBar, Style }) => {
          StatusBar.setStyle({ style: light ? Style.Light : Style.Dark }).catch(() => undefined);
          StatusBar.setBackgroundColor({ color: light ? '#eef2f7' : '#060a13' }).catch(() => undefined);
        });
      }
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}
