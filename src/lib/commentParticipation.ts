import { isDemo } from '../api/demo';
import { readCookie } from '../api/transport';

const listeners = new Set<() => void>();
let accountKey: string | undefined;
let commentedPids = new Set<number>();

function forCurrentAccount() {
    const uid = isDemo ? 'demo' : readCookie('pku_uid');
    const key = uid ? `qiushui-treehole-commented:${uid}` : '';
    if (key === accountKey) return commentedPids;
    accountKey = key;
    commentedPids = new Set();
    if (key) {
        try {
            const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
            if (Array.isArray(saved)) {
                commentedPids = new Set(saved.filter((pid) => Number.isSafeInteger(pid) && pid > 0));
            }
        } catch {
            // The current session can still track participation when storage is unavailable.
        }
    }
    return commentedPids;
}

export function hasCommented(pid: number) {
    return forCurrentAccount().has(pid);
}

export function subscribeToCommentParticipation(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function recordCommentParticipation(pid: number) {
    const pids = forCurrentAccount();
    if (pids.has(pid)) return;
    pids.add(pid);
    if (accountKey) {
        try {
            localStorage.setItem(accountKey, JSON.stringify([...pids]));
        } catch {
            // Keep the in-memory value if the browser rejects persistence.
        }
    }
    listeners.forEach((listener) => listener());
}
