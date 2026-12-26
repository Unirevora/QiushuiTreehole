/** Expire after a fixed lifetime. Local edits do not refresh the age of a server response. */
export function createTtlCache<K, V>(limit: number, ttlMs: number, now: () => number) {
    const entries = new Map<K, { value: V; expires: number }>();

    function getEntry(key: K) {
        const entry = entries.get(key);
        if (entry && now() >= entry.expires) {
            entries.delete(key);
            return undefined;
        }
        return entry;
    }

    return {
        read: (key: K) => getEntry(key)?.value,
        write(key: K, value: V) {
            entries.delete(key);
            entries.set(key, { value, expires: now() + ttlMs });
            if (entries.size > limit) {
                const oldest = entries.keys().next();
                if (!oldest.done) entries.delete(oldest.value);
            }
        },
        update(key: K, edit: (value: V) => V) {
            const entry = getEntry(key);
            if (entry) entry.value = edit(entry.value);
        },
        keys: () => entries.keys(),
        delete: (key: K) => entries.delete(key),
    };
}
