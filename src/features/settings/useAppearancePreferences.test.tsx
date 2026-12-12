// @vitest-environment jsdom
import { act, fireEvent, render, renderHook } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { defaultBackgroundEffects, readBackgroundEffects } from '../../lib/backgroundEffects';
import { loadCustomBackgroundUrl, saveCustomBackgroundBlob } from '../../lib/backgroundStore';
import { readTypography } from '../../lib/typography';
import { BackgroundDialog } from './BackgroundDialog';
import { useAppearancePreferences } from './useAppearancePreferences';

vi.mock('../../lib/backgroundStore', () => ({
    loadCustomBackgroundUrl: vi.fn(async () => null),
    saveCustomBackgroundBlob: vi.fn(async () => null),
}));

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

test('legacy colors apply immediately while typography previews can be discarded or saved', async () => {
    localStorage.setItem('treehole-art-theme-color', '#426489');
    localStorage.setItem('treehole-art-typography', '{"font":"browser","size":15}');
    const { result, unmount } = renderHook(useAppearancePreferences);
    await act(async () => {});
    const root = document.documentElement;
    expect(root.style.getPropertyValue('--custom-dark-accent')).toBe('#9fb0c3');
    act(() => result.current.changeThemeColor(null));
    expect(localStorage.getItem('qiushui-treehole-theme-color')).toBe('');
    expect(root.style.getPropertyValue('--custom-dark-accent')).toBe('');

    const draft = { font: 'source-han', size: 20 } as const;
    act(() => result.current.setTypographyPreview(draft));
    expect(root.dataset.bodyFont).toBe('source-han');
    expect(root.style.getPropertyValue('--reading-size')).toBe('20px');
    expect(result.current.savedReadingSize).toBe(15);
    expect(readTypography().size).toBe(15);
    act(() => result.current.setTypographyPreview(null));
    expect(root.dataset.bodyFont).toBe('browser');
    expect(root.style.getPropertyValue('--reading-size')).toBe('15px');
    act(() => result.current.saveTypography(draft));
    expect(readTypography()).toEqual(draft);
    unmount();
    expect(root.style.getPropertyValue('--reading-size')).toBe('');
});

test('a delayed load cannot undo removal, and replaced or late blob URLs are released', async () => {
    vi.mocked(loadCustomBackgroundUrl).mockResolvedValueOnce('blob:stale');
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    const { result, unmount } = renderHook(useAppearancePreferences);
    const apply = result.current.applyBackground;
    act(() => apply(null));
    await act(async () => {});
    expect(result.current.background).toBeNull();
    act(() => {
        apply('blob:first');
        apply('blob:first');
        apply('data:image/jpeg;base64,AA==');
        apply('blob:second');
    });
    unmount();
    apply('blob:late-save');
    expect(revoke.mock.calls.flat()).toEqual(['blob:stale', 'blob:first', 'blob:second', 'blob:late-save']);
});

function openBackground() {
    const onChange = vi.fn();
    const onEffectsChange = vi.fn();
    const view = render(
        <BackgroundDialog
            background={null}
            effects={readBackgroundEffects()}
            onChange={onChange}
            onEffectsChange={onEffectsChange}
            onClose={() => view.unmount()}
        />,
    );
    return { ...view, onChange, onEffectsChange };
}

test('legacy blur is clamped and editing a slider changes only the preview until saved', () => {
    localStorage.setItem('qiushui-background-effects', '{"blur":35,"controlBlur":-1,"transparency":12.6}');
    const original = { backgroundBlur: 32, controlBlur: 0, transparency: 13 };
    expect(readBackgroundEffects()).toEqual(original);
    const view = openBackground();
    fireEvent.change(view.getByLabelText('背景模糊'), { target: { value: '8' } });
    expect(view.getByRole('img').style.getPropertyValue('--background-blur')).toBe('8px');
    fireEvent.click(view.getByText('取消'));
    expect(readBackgroundEffects()).toEqual(original);
    expect(view.onEffectsChange).not.toHaveBeenCalled();
    const next = openBackground();
    fireEvent.change(next.getByLabelText('背景模糊'), { target: { value: '8' } });
    fireEvent.click(next.getByText('保存'));
    expect(readBackgroundEffects()).toEqual({ ...original, backgroundBlur: 8 });
    expect(next.onEffectsChange).toHaveBeenCalledWith(readBackgroundEffects());
    expect(saveCustomBackgroundBlob).not.toHaveBeenCalled();
});

test('reset discards a pending image encode and cancel releases the next preview URL', async () => {
    const bitmap = { close: vi.fn(), width: 800, height: 600 };
    vi.stubGlobal('createImageBitmap', async () => bitmap);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        fillRect: vi.fn(),
        drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    const encode = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(() => {});
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview');
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    const view = openBackground();
    const input = view.container.querySelector('input[type=file]')!;
    const choose = () =>
        fireEvent.change(input, { target: { files: [new File([], 'a.png', { type: 'image/png' })] } });
    const image = new Blob([], { type: 'image/webp' });
    await act(async () => {
        choose();
    });
    expect(bitmap.close).toHaveBeenCalledOnce();
    await act(async () => {
        fireEvent.click(view.getByText('恢复默认'));
    });
    await act(async () => encode.mock.calls[0][0](image));
    expect(create).not.toHaveBeenCalled();
    expect(view.onEffectsChange).toHaveBeenCalledWith(defaultBackgroundEffects);
    expect(saveCustomBackgroundBlob).toHaveBeenCalledWith(null);
    await act(async () => {
        choose();
    });
    await act(async () => encode.mock.calls[1][0](image));
    expect(view.container.querySelector('img')?.src).toBe('blob:preview');
    fireEvent.click(view.getByText('取消'));
    expect(revoke).toHaveBeenCalledWith('blob:preview');
    expect(saveCustomBackgroundBlob).toHaveBeenCalledOnce();
});
