// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { writeClipboard } from './clipboard';

const previous = Object.getOwnPropertyDescriptor(document, 'execCommand');

afterEach(() => {
    if (previous) Object.defineProperty(document, 'execCommand', previous);
    else Reflect.deleteProperty(document, 'execCommand');
    vi.unstubAllGlobals();
});

describe('writeClipboard', () => {
    it('uses the browser clipboard without inserting a textarea', async () => {
        const writeText = vi.fn();
        vi.stubGlobal('navigator', { clipboard: { writeText } });
        await writeClipboard('秋水');
        expect(writeText).toHaveBeenCalledExactlyOnceWith('秋水');
        expect(document.querySelector('textarea')).toBeNull();
    });

    it.each([
        ['returns false', (): boolean => false],
        [
            'throws',
            (): never => {
                throw new Error('拒绝复制');
            },
        ],
    ] as const)('reports failure and restores focus if the fallback %s', async (_, execCommand) => {
        vi.stubGlobal('navigator', {});
        Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommand });
        const button = document.body.appendChild(document.createElement('button'));
        try {
            button.focus();
            await expect(writeClipboard('秋水')).rejects.toThrow();
            expect(document.querySelector('textarea')).toBeNull();
            expect(document.activeElement).toBe(button);
        } finally {
            button.remove();
        }
    });
});
