import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { FirebaseErrorBoundary } from './components/auth/FirebaseErrorBoundary';
import {
  applyAppearanceToDocument,
  loadAppearance,
} from './services/appearanceStorage';
import './index.css';

// Apply persisted appearance preferences immediately before first React paint
applyAppearanceToDocument(loadAppearance());

// Keep "system" theme mode synced with OS color-scheme changes
if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const handleSystemThemeChange = () => {
    const current = loadAppearance();
    if (current.themeMode === 'system') {
      applyAppearanceToDocument(current);
    }
  };
  mediaQuery.addEventListener('change', handleSystemThemeChange);
}

createRoot(document.getElementById('root')!).render(
  <FirebaseErrorBoundary>
    <App />
  </FirebaseErrorBoundary>
);
