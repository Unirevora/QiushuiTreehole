import './styles.css';
import { mountApp } from './mount';

// Local preview has its own document. Only the userscript replaces the official page.
if (/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) {
    if (import.meta.env.MODE === 'browser') {
        const preview = new URLSearchParams(location.search);
        if (preview.has('android')) {
            // Use the APK's fonts and safe-area rules with local demo data only.
            await import('../android/android.css');
            const root = document.documentElement;
            root.style.setProperty('--status-bar-height', '28px');
            root.toggleAttribute('data-ime', preview.has('ime'));
        }
    }
    mountApp(document.getElementById('root')!);
}
