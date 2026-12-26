import type { Hole } from '../types';
import { createTtlCache } from './ttlCache';

type Edit = (hole: Hole) => Hole;
type PendingHole = {
    result: Promise<Hole>;
    controller: AbortController;
    consumers: number;
    resolve: (hole: Hole) => void;
    edits: Edit[];
};

export function createHoleCache(
    loader: (pid: number, signal?: AbortSignal) => Promise<Hole>,
    now: () => number = Date.now,
) {
    const cached = createTtlCache<number, Hole>(48, 30_000, now);
    const pending = new Map<number, PendingHole>();

    function store(pid: number, hole: Hole) {
        const entry = pending.get(pid);
        const next = entry?.edits.reduce((current, edit) => edit(current), hole) ?? hole;
        cached.write(pid, next);
        if (!entry) return;
        pending.delete(pid);
        entry.resolve(next);
    }

    function write(hole: Hole) {
        // An embedded post can satisfy readers before the detail request finishes.
        const request = pending.get(hole.pid);
        store(hole.pid, hole);
        request?.controller.abort();
    }

    function update(pid: number, edit: Edit) {
        cached.update(pid, edit);
        pending.get(pid)?.edits.push(edit);
    }

    function updateAll(edit: Edit) {
        for (const pid of cached.keys()) cached.update(pid, edit);
        for (const entry of pending.values()) entry.edits.push(edit);
    }

    function startLoad(pid: number): PendingHole {
        const controller = new AbortController();
        let resolve!: (hole: Hole) => void;
        const result = new Promise<Hole>((accept, reject) => {
            resolve = accept;
            loader(pid, controller.signal)
                .then((hole) => {
                    if (controller.signal.aborted) return reject(controller.signal.reason);
                    store(pid, hole);
                })
                .catch(reject);
        }).finally(() => {
            if (pending.get(pid) === entry) pending.delete(pid);
        });
        const entry: PendingHole = { result, controller, consumers: 0, resolve, edits: [] };
        pending.set(pid, entry);
        return entry;
    }

    function load(pid: number, signal?: AbortSignal): Promise<Hole> {
        if (signal?.aborted) return Promise.reject(new DOMException('Aborted', 'AbortError'));
        const hit = cached.read(pid);
        if (hit) return Promise.resolve(hit);

        const entry = pending.get(pid) ?? startLoad(pid);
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

    return { read: cached.read, write, update, updateAll, load };
}
