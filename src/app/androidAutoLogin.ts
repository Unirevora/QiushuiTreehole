import { watchAndroidLogin } from './androidLoginWatch';

// The WebView injects this small, self-contained bundle only on official feed routes.
// Never return account data, cookies or storage values to the native layer.
if (location.origin === 'https://treehole.pku.edu.cn' && document.readyState === 'complete') {
    void watchAndroidLogin(() => location.replace('/web/?qiushui_android=1'));
}
