import bodyFontUrl from '../assets/fonts/qiushui-body.woff2?url';

let registered = false;

/** Keep the large variable font out of the stylesheet and skip decoding it in browser-font mode. */
export function ensureBodyFont() {
    if (registered || typeof FontFace === 'undefined') return;
    // Vite emits a cacheable URL for the web and an embedded data URL for the userscript.
    const source =
        typeof Uint8Array.fromBase64 === 'function' && bodyFontUrl.startsWith('data:')
            ? Uint8Array.fromBase64(bodyFontUrl.slice(bodyFontUrl.indexOf(',') + 1))
            : `url("${bodyFontUrl}") format("woff2")`;
    document.fonts.add(new FontFace('QiushuiBody', source, { weight: '500 700', display: 'swap' }));
    registered = true;
}
