import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

/** Application entrypoint mounting RecipeLab into #root. */
createRoot(document.getElementById('root')!).render(<App />);
