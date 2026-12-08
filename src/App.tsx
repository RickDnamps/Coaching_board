import { useEffect } from 'react';
import { App as CapApp } from '@capacitor/app';
import { useNav } from './state/nav';
import { useEditor } from './state/editor';
import { HomeScreen } from './home/HomeScreen';
import { EditorScreen } from './editor/EditorScreen';
import { CompareScreen } from './compare/CompareScreen';
import { TeamScreen } from './team/TeamScreen';
import { ConfirmHost, popBack, PromptHost, Toasts } from './ui/common';
import { isNative } from './platform';
import { useTheme } from './ui/theme';
import { ErrorBoundary } from './ui/ErrorBoundary';

export function App() {
  const route = useNav((s) => s.route);
  const hasPlay = useEditor((s) => !!s.play);
  useTheme();

  // Bouton retour Android : ferme la feuille ouverte ou revient à l'écran précédent.
  useEffect(() => {
    if (!isNative) return;
    const sub = CapApp.addListener('backButton', () => {
      if (!popBack()) CapApp.minimizeApp();
    });
    return () => {
      sub.then((s) => s.remove());
    };
  }, []);

  let screen;
  if ((route.name === 'editor' || route.name === 'compare') && !hasPlay) screen = <HomeScreen />;
  else if (route.name === 'editor') screen = <EditorScreen />;
  else if (route.name === 'compare') screen = <CompareScreen />;
  else if (route.name === 'team') screen = <TeamScreen />;
  else screen = <HomeScreen key="home" initialTab={route.tab} />;

  return (
    <>
      <ErrorBoundary
        onHome={() => {
          useEditor.getState().close();
          useNav.getState().go({ name: 'home' });
        }}
      >
        {screen}
      </ErrorBoundary>
      <PromptHost />
      <ConfirmHost />
      <Toasts />
    </>
  );
}
