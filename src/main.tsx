import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Reveal-on-scroll hiding is scoped to this class, so content can never be
// hidden by a stylesheet that no script is driving.
document.documentElement.classList.add('reveal-js');

createRoot(document.getElementById('root')!).render(<App />);
