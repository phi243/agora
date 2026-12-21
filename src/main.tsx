import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/marcellus/latin-400.css';
import '@fontsource-variable/figtree/wght.css';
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
