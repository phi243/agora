import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import './styles.css';
import { App } from './App';
import { estNatif } from './lib/catalogue';
import { chargerStockage } from './lib/stockage';
import { initialiserEtat } from './lib/store';

if (estNatif()) document.documentElement.classList.add('natif');

chargerStockage().finally(() => {
  initialiserEtat();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
