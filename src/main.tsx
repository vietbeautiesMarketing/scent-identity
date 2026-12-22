import { useGLTF } from '@react-three/drei';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';
import { initAnalytics } from './utils/analytics';
import { useWorkshopStore } from './store/useWorkshopStore';

initAnalytics();
useGLTF.setDecoderPath('/draco/');

if (import.meta.env.DEV) {
  // Dev-only handle for manual QA and perf scripts in the browser console.
  (window as unknown as { __miyakoStore?: typeof useWorkshopStore }).__miyakoStore =
    useWorkshopStore;
  void import('./state/motionBridge').then((m) => {
    (window as unknown as { __miyakoMotion?: typeof m }).__miyakoMotion = m;
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
