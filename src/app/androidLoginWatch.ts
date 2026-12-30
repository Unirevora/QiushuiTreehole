import { confirmAndroidSession } from '../api/androidSession';
import { sessionToken } from '../api/transport';
import { delay } from '../lib/abortableDelay';

type Watch = { url: string; controller: AbortController };
const page = window as Window & { qiushuiLoginWatch?: Watch };

function busy() {
    return (
        document.visibilityState === 'hidden' ||
        !!document.querySelector(
            'input[type="password"], input[autocomplete="one-time-code"], dialog[open], [aria-modal="true"], iframe[src*="captcha"]',
        )
    );
}

export async function watchAndroidLogin(enter: () => void) {
    const url = location.href;
    if (page.qiushuiLoginWatch?.url === url) return;
    page.qiushuiLoginWatch?.controller.abort();
    const controller = new AbortController();
    const { signal } = controller;
    page.qiushuiLoginWatch = { url, controller };
    const stop = () => controller.abort();
    const timeout = setTimeout(stop, 90000);
    window.addEventListener('pagehide', stop, { once: true });
    try {
        let rejected = '';
        let failures = 0;
        while (!signal.aborted && location.href === url) {
            // The official SPA can save the session after the initial document has loaded.
            await delay(500, signal);
            if (location.href !== url || busy()) continue;
            const token = sessionToken('chapi');
            if (!token || rejected === token) continue;
            let ready: boolean;
            try {
                ready = await confirmAndroidSession(signal);
            } catch {
                if (signal.aborted || ++failures >= 2) return;
                await delay(2000, signal);
                continue;
            }
            if (signal.aborted || location.href !== url) return;
            if (token !== sessionToken('chapi')) continue;
            if (!ready) {
                rejected = token;
                continue;
            }
            if (!busy()) {
                enter();
                return;
            }
        }
    } catch {
        // Timeout, page exit or unavailable storage: leave the official UI and manual entry intact.
    } finally {
        clearTimeout(timeout);
        window.removeEventListener('pagehide', stop);
        if (page.qiushuiLoginWatch?.controller === controller) delete page.qiushuiLoginWatch;
    }
}
