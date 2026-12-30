import { useSyncExternalStore } from 'react';
import { cachedVersion, checkReleaseUpdate } from '../../lib/releaseUpdate';

type ReleaseUpdateState = {
    status: 'checking' | 'failed' | 'ready';
    version?: string;
    installUrl?: string;
    error?: string;
};

const checking: ReleaseUpdateState = { status: 'checking' };
let state = checking;
let active: AbortController | undefined;
const listeners = new Set<() => void>();

function publish(next: ReleaseUpdateState) {
    if (state === next) return;
    state = next;
    listeners.forEach((notify) => notify());
}

async function request(fresh: boolean) {
    if (!fresh) {
        if (active) return;
        if (state.status === 'ready' && state.version === cachedVersion(__APP_VERSION__)) return;
    }
    active?.abort();
    const controller = new AbortController();
    active = controller;
    publish(checking);
    let next: ReleaseUpdateState;
    try {
        const release = await checkReleaseUpdate(__APP_VERSION__, fresh, controller.signal);
        next = { status: 'ready', ...release };
    } catch (error) {
        next = {
            status: 'failed',
            error: error instanceof Error ? error.message : '检查更新失败',
        };
    }
    if (active !== controller) return;
    active = undefined;
    publish(next);
}

function subscribe(notify: () => void) {
    if (import.meta.env.MODE === 'android') return () => {};
    listeners.add(notify);
    void request(false);
    return () => {
        listeners.delete(notify);
        if (listeners.size) return;
        // StrictMode re-subscribes in the same turn. Keep its in-flight request.
        queueMicrotask(() => {
            if (listeners.size) return;
            active?.abort();
            active = undefined;
            state = checking;
        });
    };
}

const check = () => request(true);
const snapshot = () => state;

/** The sidebar badge and About dialog always show the same check, including manual retries. */
export function useReleaseUpdate() {
    const state = useSyncExternalStore(subscribe, snapshot);
    return { state, check, updateAvailable: state.status === 'ready' && Boolean(state.installUrl) };
}
