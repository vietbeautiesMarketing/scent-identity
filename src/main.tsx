import { useGLTF } from '@react-three/drei';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { initAnalytics } from './utils/analytics';

initAnalytics();
useGLTF.setDecoderPath('/draco/');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
