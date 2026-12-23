import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@efds-ui/core/index.css';
import '@efds-ui/themes/index.css';
import './observatorio.css';
import { App } from './App';
import { aplicarModoGuardado } from './modo';

// Antes do primeiro desenho: o modo escolhido já vale (sem piscar o claro).
aplicarModoGuardado();

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
