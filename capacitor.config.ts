// Configuration Capacitor — Coaching Board (tableau tactique de dek hockey)
// NB : chargé par le CLI via le « type stripping » de Node : seulement des annotations effaçables.
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.coachingboard.dek',
  appName: 'Coaching Board',
  webDir: 'dist',
  backgroundColor: '#060a13',
  server: {
    // Servie depuis https://localhost : origine sécurisée (IndexedDB persistant, WebCodecs…).
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    // Requêtes réseau en natif (import Carte Dek) : pas de blocage CORS.
    CapacitorHttp: { enabled: true },
    SplashScreen: {
      launchShowDuration: 500,
      launchAutoHide: true,
      launchFadeOutDuration: 200,
      backgroundColor: '#060a13',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#060a13',
    },
  },
};

export default config;
