import { delay } from '../lib/abortableDelay';

export const isDemo = !__PUBLIC_USERSCRIPT__ && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
export const mockImageFiles = new Map<number, File>();
export const mockMediaFiles = new Map<number, File>();

export function waitForDemo(signal?: AbortSignal) {
    return delay(280, signal);
}
