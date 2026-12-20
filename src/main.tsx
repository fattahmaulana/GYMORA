import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles.css';
import App from './App';
import { isNative } from './lib/native';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Offline support on the web build only (the APK already ships its files).
if (!isNative && import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* host may block service workers */ });
  });
}
