// Entry point: fonts, theme tokens, the service worker and the app.
import '@fontsource/alegreya/400.css';
import '@fontsource/alegreya/400-italic.css';
import '@fontsource/alegreya/700.css';
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english-sc/400.css';
import './ui/tokens.css';
import './ui/global.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app/App';

registerSW({ immediate: true });

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Development helpers for trying screens by hand. Not part of the built site.
if (import.meta.env.DEV) {
  void import('./data/sampleGame').then((module) => {
    (window as unknown as Record<string, unknown>).storytellerDev = { createPracticeGame: module.createPracticeGame };
  });
}
