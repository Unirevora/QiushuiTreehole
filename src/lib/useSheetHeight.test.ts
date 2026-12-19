// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useSheetHeight } from './useSheetHeight';

it('keeps the visible height through a loading state and resizes directly to the result', () => {
    const sheet = document.createElement('section');
    const ref = { current: sheet };
    const animate = vi.spyOn(sheet, 'animate');
    const height = vi.spyOn(sheet, 'offsetHeight', 'get').mockReturnValue(480);
    const { rerender } = renderHook((pending: boolean) => useSheetHeight(ref, true, 'tab', pending), {
        initialProps: false,
    });
    height.mockReturnValue(150);
    rerender(true);
    expect(sheet.style.height).toBe('480px');
    expect(animate).not.toHaveBeenCalled();
    height.mockReturnValue(320);
    rerender(false);
    expect(sheet.style.height).toBe('');
    expect(animate.mock.calls[0][0]).toEqual([{ height: '480px' }, { height: '320px' }]);
});

it('starts at the first natural height, retargets in flight and forgets the height on close', () => {
    const sheet = document.createElement('section');
    const ref = { current: sheet };
    const cancel = vi.fn();
    const animate = vi
        .spyOn(sheet, 'animate')
        .mockReturnValue({ playState: 'running', cancel } as unknown as Animation);
    const height = vi.spyOn(sheet, 'offsetHeight', 'get').mockReturnValue(165);
    const { rerender } = renderHook(({ open, key }) => useSheetHeight(ref, open, key), {
        initialProps: { open: true, key: 'pending' },
    });
    expect(animate).not.toHaveBeenCalled();
    height.mockReturnValue(480);
    rerender({ open: true, key: 'loaded' });
    expect(animate.mock.calls[0][0]).toEqual([{ height: '165px' }, { height: '480px' }]);
    height.mockReturnValueOnce(280).mockReturnValue(220);
    rerender({ open: true, key: 'filtered' });
    expect(cancel).toHaveBeenCalledOnce();
    expect(animate.mock.calls[1][0]).toEqual([{ height: '280px' }, { height: '220px' }]);
    rerender({ open: false, key: 'filtered' });
    expect(cancel).toHaveBeenCalledTimes(2);
    height.mockReturnValue(165);
    rerender({ open: true, key: 'pending' });
    expect(animate).toHaveBeenCalledTimes(2);
});
