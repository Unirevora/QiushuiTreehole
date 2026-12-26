import { expect, test } from 'vitest';
import { readPreference, tryWritePreference, writePreference } from './preferences';

test('reads a legacy preference until a QiushuiTreehole value is saved', () => {
    const entries = new Map([['treehole-art-blocking-words', '旧屏蔽词']]);
    const storage = {
        getItem: (key: string) => entries.get(key) ?? null,
        setItem: (key: string, value: string) => {
            entries.set(key, value);
        },
    };

    expect(readPreference('blocking-words', storage)).toBe('旧屏蔽词');
    writePreference('blocking-words', '', storage);

    expect(readPreference('blocking-words', storage)).toBe('');
    expect(entries.get('qiushui-treehole-blocking-words')).toBe('');
    expect(entries.get('treehole-art-blocking-words')).toBe('旧屏蔽词');
    expect(readPreference('theme', storage)).toBeNull();
});

test('a blocked storage getter degrades reads and automatic writes, but explicit saves still fail', () => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        get() {
            throw new DOMException('Storage disabled', 'SecurityError');
        },
    });
    try {
        expect(readPreference('theme')).toBeNull();
        expect(tryWritePreference('search-history', '[]')).toBe(false);
        expect(() => writePreference('typography', '{}')).toThrow('Storage disabled');
    } finally {
        if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
        else Reflect.deleteProperty(globalThis, 'localStorage');
    }
});
