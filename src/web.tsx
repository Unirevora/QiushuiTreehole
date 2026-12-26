import './styles.css';
import { mountApp } from './mount';

// Local preview has its own document. Only the userscript replaces the official page.
if (/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) {
    mountApp(document.getElementById('root')!);
}
