import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/roboto-flex';
import '@fontsource-variable/noto-sans-jp';
import 'material-symbols/rounded.css';
import '@docollab/ui-theme/tokens.css';
import './styles/global.css';
import './styles/editor.css';
import { App } from './App';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element #root was not found');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
