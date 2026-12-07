import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource/bebas-neue';
import './styles.css';
import { App } from './App';
import { isNative } from './platform';

async function setupNative() {
  if (!isNative) return;
  const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([import('@capacitor/status-bar'), import('@capacitor/splash-screen')]);
  StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
  StatusBar.setBackgroundColor({ color: '#060a13' }).catch(() => undefined);
  SplashScreen.hide().catch(() => undefined);
}

// Les polices doivent être chargées avant de dessiner la surface (canvas).
document.fonts?.ready.finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  setupNative();
});
