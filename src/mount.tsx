import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

export function mountApp(root: HTMLElement) {
    document.documentElement.classList.add('qiushui-treehole-active');
    createRoot(root).render(
        <StrictMode>
            <App />
        </StrictMode>,
    );
}
