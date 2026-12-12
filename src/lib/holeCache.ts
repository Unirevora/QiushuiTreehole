import type { Hole } from '../types';

const HOLE_CACHE_TTL_MS = 30_000;
const HOLE_CACHE_LIMIT = 48;
type PendingHole = {
    result: Promise<Hole>;
    controller: AbortController;
    consumers: number;
};

export function createHoleCache(
    loader: (pid: number, signal?: AbortSignal) => Promise<Hole>,
    now: () => number = Date.now,
) {
    const cached = new Map<number, { hole: Hole; at: number }>();
    const pending = new Map<number, PendingHole>();

    function read(pid: number): Hole | undefined {
        const entry = cached.get(pid);
        if (!entry) return undefined;
        if (now() - entry.at >= HOLE_CACHE_TTL_MS) {
            cached.delete(pid);
            return undefined;
        }
        return entry.hole;
    }

    function write(hole: Hole) {
        cached.delete(hole.pid);
        cached.set(hole.pid, { hole, at: now() });
        if (cached.size > HOLE_CACHE_LIMIT) {
            const oldest = cached.keys().next();
            if (!oldest.done) cached.delete(oldest.value);
        }
    }

    function load(pid: number, signal?: AbortSignal): Promise<Hole> {
        if (signal?.aborted) return Promise.reject(new DOMException('Aborted', 'AbortError'));
        const hit = read(pid);
        if (hit) return Promise.resolve(hit);

        let inflight = pending.get(pid);
        if (!inflight) {
            const controller = new AbortController();
            const result = loader(pid, controller.signal)
                .then((hole) => {
                    if (!controller.signal.aborted) write(hole);
                    return hole;
                })
                .finally(() => {
                    if (pending.get(pid) === inflight) pending.delete(pid);
                });
            inflight = { result, controller, consumers: 0 };
            pending.set(pid, inflight);
        }

        const entry = inflight;
        entry.consumers += 1;
        if (!signal) return entry.result;
        return new Promise<Hole>((resolve, reject) => {
            const onAbort = () => {
                if (--entry.consumers === 0 && pending.get(pid) === entry) {
                    pending.delete(pid);
                    entry.controller.abort();
                }
                reject(new DOMException('Aborted', 'AbortError'));
            };
            signal.addEventListener('abort', onAbort, { once: true });
            entry.result.then(
                (hole) => {
                    signal.removeEventListener('abort', onAbort);
                    resolve(hole);
                },
                (error) => {
                    signal.removeEventListener('abort', onAbort);
                    reject(error);
                },
            );
        });
    }

    return { read, write, load };
}
