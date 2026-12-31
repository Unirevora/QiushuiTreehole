import { mountApp } from './mount';
import styles from './styles.css?inline';
import favicon from './assets/favicon.svg?raw';
import headingFontLicense from './assets/fonts/source-han-serif-OFL.txt?raw';
import bodyFontLicense from './assets/fonts/source-han-sans-OFL.txt?raw';

const faviconUrl = `data:image/svg+xml,${encodeURIComponent(favicon)}`;

const isNewTreeholePage =
    window.location.hostname === 'treehole.pku.edu.cn' && window.location.pathname.startsWith('/ch/');

if (isNewTreeholePage) {
    window.location.replace('https://treehole.pku.edu.cn/web/');
} else {
    startQiushuiTreehole();
}

function startQiushuiTreehole() {
    const isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
    const isTreeholeWeb =
        window.location.hostname === 'treehole.pku.edu.cn' && /^\/web\/?$/.test(window.location.pathname);
    const officialSelector =
        'script, style:not(#qiushui-treehole-styles), link[rel="stylesheet"], link[rel="preload"], link[rel="prefetch"], body > #app';
    let officialPageObserver: MutationObserver | null = null;

    function removeMatches(scope: ParentNode) {
        scope.querySelectorAll(officialSelector).forEach((node) => node.remove());
    }

    function removeOfficialPage() {
        removeMatches(document);
        const observer = new MutationObserver((records) => {
            for (const record of records) {
                for (const node of record.addedNodes) {
                    if (!(node instanceof Element)) continue;
                    if (node.matches(officialSelector)) node.remove();
                    else if (node.firstElementChild) removeMatches(node);
                }
            }
        });
        officialPageObserver = observer;
        observer.observe(document.documentElement ?? document, { childList: true, subtree: true });
        window.addEventListener('pagehide', () => observer.disconnect(), { once: true });
    }

    if (isTreeholeWeb) removeOfficialPage();

    function mount() {
        if (!isLocal && !isTreeholeWeb) return;

        if (isTreeholeWeb) {
            officialPageObserver?.disconnect();
            removeMatches(document);
            // Use the device width for the phone breakpoint and leave pinch zoom available.
            const viewport =
                document.head.querySelector<HTMLMetaElement>('meta[name="viewport"]') ??
                document.createElement('meta');
            viewport.name = 'viewport';
            viewport.content = 'width=device-width, initial-scale=1, interactive-widget=resizes-content';
            if (!viewport.isConnected) document.head.appendChild(viewport);
        }
        document.querySelectorAll('link[rel~="icon"]').forEach((icon) => icon.remove());
        const icon = document.createElement('link');
        icon.rel = 'icon';
        icon.type = 'image/svg+xml';
        icon.href = faviconUrl;
        document.head.appendChild(icon);
        if (!document.getElementById('qiushui-treehole-styles')) {
            const style = document.createElement('style');
            style.id = 'qiushui-treehole-styles';
            style.textContent = `/*${headingFontLicense}\n${bodyFontLicense}*/\n${styles}`;
            document.head.appendChild(style);
        }
        let root = document.getElementById('qiushui-treehole-root') ?? document.getElementById('root');
        if (!root) {
            root = document.createElement('div');
            root.id = 'qiushui-treehole-root';
            (document.body ?? document.documentElement).appendChild(root);
        }
        mountApp(root);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount, { once: true });
    } else {
        mount();
    }
}
