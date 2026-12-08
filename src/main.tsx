import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource/bebas-neue';
import './styles.css';
import './theme.css';
import { App } from './App';
import { isNative } from './platform';
import { restoreIfEmpty } from './state/autobackup';
import { toast } from './state/toast';

async function setupNative() {
  if (!isNative) return;
  const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([import('@capacitor/status-bar'), import('@capacitor/splash-screen')]);
  StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
  StatusBar.setBackgroundColor({ color: '#060a13' }).catch(() => undefined);
  SplashScreen.hide().catch(() => undefined);
}

// Les polices doivent être chargées avant de dessiner la surface (canvas).
// Au démarrage : récupère la copie de secours si la base a été effacée (APK seulement).
Promise.all([document.fonts?.ready, restoreIfEmpty()]).then(([, restored]) => {
  if (restored) setTimeout(() => toast('Tes jeux et ton équipe ont été récupérés depuis la copie de secours', 'success'), 800);
}).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  setupNative();
});
