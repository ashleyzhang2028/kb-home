import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
// Astryx styles: reset → components → theme (order matters).
// The generated theme module also loads the theme CSS and fonts.
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
// Flags are hand-rolled in header.css (two inline SVGs in public/img) — the
// full flag-icons package would ship 813 KB of CSS + 3.4 MB of unused flags.
import './motion.css';
import './header.css';
import './takuzu.css';
import './puzzles.css';
import '../astryx-themes';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
