// @vitest-environment jsdom
import { act, fireEvent, render, renderHook } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { defaultBackgroundEffects, readBackgroundEffects } from '../../lib/backgroundEffects';
import { loadCustomBackgroundUrl, saveCustomBackgroundBlob } from '../../lib/backgroundStore';
import { scrollBehavior } from '../../lib/motion';
import { defaultTypography, readTypography } from '../../lib/typography';
import { sharedThemeColor } from '../../lib/themeColor';
import { BackgroundDialog } from './BackgroundDialog';
import { ThemeColorDialog } from './ThemeColorDialog';
import { useTheme } from '../../app/useTheme';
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

function ColorPreview() {
    const { themePicker } = useTheme();
    const { themeColor, setThemePreview, changeThemeColor } = useAppearancePreferences();
    return (
        <ThemeColorDialog
            themePicker={themePicker}
            color={themeColor}
            onChange={changeThemeColor}
            onPreview={setThemePreview}
            onClose={() => setThemePreview(undefined)}
        />
    );
}

test('unavailable storage permits a temporary theme but keeps failed preference saves open', async () => {
    const fail = () => {
        throw new Error('Storage disabled');
    };
    vi.stubGlobal('localStorage', { getItem: fail, setItem: fail });
    const onNotice = vi.fn();
    const theme = renderHook(() => useTheme(onNotice));
    expect(theme.result.current.themeMode).toBe('system');
    act(() => theme.result.current.cycleTheme());
    expect(theme.result.current.themeMode).toBe('dark');
    expect(onNotice).toHaveBeenCalledOnce();
    theme.unmount();

    const view = render(<ColorPreview />);
    await act(async () => {});
    fireEvent.click(view.getByText('未名蓝'));
    fireEvent.click(view.getByText('保存'));
    expect(view.getByRole('alert').textContent).toContain('未能保存偏好');
    expect(view.getByRole('dialog').hasAttribute('open')).toBe(true);
    expect(document.documentElement.style.getPropertyValue('--custom-dark-accent')).toBe('#9fb0c3');
});

test('theme previews are reversible and invalid hex input cannot be saved', async () => {
    const view = render(<ColorPreview />);
    await act(async () => {});
    const accent = () => document.documentElement.style.getPropertyValue('--custom-dark-accent');
    const stored = () => localStorage.getItem('qiushui-treehole-theme-color');
    const before = accent();
    const original = stored();
    const picker = view.getByRole('button', { name: '自定义颜色' });
    const controls = view.getByRole('group', { name: '自定义取色器', hidden: true });
    expect(controls.parentElement?.hasAttribute('inert')).toBe(true);
    fireEvent.click(picker);
    expect(controls.parentElement?.hasAttribute('inert')).toBe(false);
    fireEvent.keyDown(controls, { key: 'Escape' });
    expect(controls.parentElement?.hasAttribute('inert')).toBe(true);
    expect(document.activeElement).toBe(picker);
    fireEvent.click(view.getByText('未名蓝'));
    expect(accent()).toBe('#9fb0c3');
    expect(stored()).toBe(original);
    fireEvent.click(view.getByText('取消'));
    expect(accent()).toBe(before);
    const hex = view.getByLabelText('十六进制色值');
    fireEvent.change(hex, { target: { value: '#123' } });
    fireEvent.click(view.getByRole('dialog'));
    expect(stored()).toBe(original);
    const save = view.getByRole('button', { name: '保存' });
    expect(save.hasAttribute('disabled')).toBe(true);
    fireEvent.change(hex, { target: { value: '#38A782' } });
    fireEvent.click(save);
    expect(stored()).toBe('#38a782');
});

test('moon modes preview live, cancel reverts, and the backdrop saves the chosen mode', async () => {
    const key = 'qiushui-treehole-theme';
    localStorage.setItem(key, 'light');
    const view = render(<ColorPreview />);
    await act(async () => {});
    const dark = view.getByRole('radio', { name: '月之暗面' });
    fireEvent.click(dark);
    expect(document.documentElement.dataset.treeholeTheme).toBe('dark');
    expect(localStorage.getItem(key)).toBe('light');
    fireEvent.click(view.getByText('取消'));
    expect(document.documentElement.dataset.treeholeTheme).toBe('light');
    fireEvent.click(dark);
    const dialog = view.getByRole('dialog');
    fireEvent.pointerDown(dark);
    fireEvent.click(dialog);
    expect(localStorage.getItem(key)).toBe('light');
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    expect(localStorage.getItem(key)).toBe('dark');
});

test('a failed color write rolls back the mode and cancel still restores the original appearance', async () => {
    const key = 'qiushui-treehole-theme';
    localStorage.setItem(key, 'light');
    const view = render(<ColorPreview />);
    await act(async () => {});
    fireEvent.click(view.getByText('月之暗面'));
    fireEvent.click(view.getByText('未名蓝'));
    const set = localStorage.setItem.bind(localStorage);
    vi.spyOn(localStorage, 'setItem').mockImplementation((name, value) => {
        if (name === 'qiushui-treehole-theme-color') throw new Error('Quota exceeded');
        set(name, value);
    });
    fireEvent.click(view.getByText('保存'));
    expect(view.getByRole('alert')).toBeTruthy();
    expect(localStorage.getItem(key)).toBe('light');
    fireEvent.click(view.getByText('取消'));
    expect(document.documentElement.dataset.treeholeTheme).toBe('light');
});

test('legacy colors apply immediately while typography previews can be discarded or saved', async () => {
    localStorage.setItem('treehole-art-theme-color', '#426489');
    localStorage.setItem('treehole-art-typography', '{"font":"browser","size":15}');
    const { result, unmount } = renderHook(useAppearancePreferences);
    await act(async () => {});
    const root = document.documentElement;
    expect(root.style.getPropertyValue('--custom-dark-accent')).toBe('#9fb0c3');
    act(() => result.current.changeThemeColor(sharedThemeColor()));
    expect(localStorage.getItem('qiushui-treehole-theme-color')).toBe('');
    expect(root.style.getPropertyValue('--custom-dark-accent')).toBe('');

    const draft = { ...defaultTypography, font: 'source-han', size: 20 } as const;
    act(() => result.current.setTypographyPreview(draft));
    expect(root.dataset.bodyFont).toBe('source-han');
    expect(root.style.getPropertyValue('--reading-size')).toBe('20px');
    expect(result.current.savedTypography.size).toBe(15);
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

function openBackground(background: string | null = null) {
    const onChange = vi.fn();
    const onEffectsChange = vi.fn();
    const view = render(
        <BackgroundDialog
            background={background}
            effects={readBackgroundEffects()}
            onChange={onChange}
            onEffectsChange={onEffectsChange}
            onClose={() => view.unmount()}
        />,
    );
    return { ...view, onChange, onEffectsChange };
}

test('retries image and effect changes together when either storage backend fails', async () => {
    const view = openBackground('blob:current');
    fireEvent.change(view.getByLabelText('背景模糊'), { target: { value: '8' } });
    fireEvent.click(view.getByText('移除背景'));
    const save = () =>
        act(async () => {
            fireEvent.click(view.getByText('保存'));
        });
    vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
        throw new Error('Quota exceeded');
    });
    await save();
    expect(view.getByRole('alert')).toBeTruthy();
    expect(saveCustomBackgroundBlob).not.toHaveBeenCalled();
    vi.mocked(saveCustomBackgroundBlob).mockRejectedValueOnce(new Error('Image refused'));
    await save();
    expect(view.onChange).not.toHaveBeenCalled();
    expect(view.onEffectsChange).not.toHaveBeenCalled();
    expect(localStorage.getItem('qiushui-background-effects')).toBeNull();
    await save();
    expect(view.onChange).toHaveBeenCalledWith(null);
    expect(readBackgroundEffects().backgroundBlur).toBe(8);
});

test('the preview shows the current image and keeps file controls outside it', () => {
    const view = openBackground('blob:current');
    const preview = view.getByRole('img', { name: '背景与动效实时预览' });
    expect(preview.querySelector('img')?.getAttribute('src')).toBe('blob:current');
    expect(preview.querySelector('input, button')).toBeNull();
    expect(preview.querySelectorAll('.glass-surface')).toHaveLength(2);
    expect(view.getByText('更换图片')).toBeTruthy();
    expect(view.queryByText('背景预览')).toBeNull();
    fireEvent.change(view.getByLabelText('背景淡化'), { target: { value: '48' } });
    const fade = view.getByLabelText('控件不透明度');
    fireEvent.change(fade, { target: { value: '0' } });
    expect(preview.style.getPropertyValue('--control-blend')).toBe('transparent 100%');
    fireEvent.change(fade, { target: { value: '100' } });
    expect(preview.style.getPropertyValue('--control-blend')).toBe('var(--surface-raised) 100%');
    expect(readBackgroundEffects().controlFade).toBe(86);
    fireEvent.click(view.getByRole('dialog'));
    expect(readBackgroundEffects().transparency).toBe(48);
    expect(readBackgroundEffects().controlFade).toBe(100);
    expect(saveCustomBackgroundBlob).not.toHaveBeenCalled();
});

test('legacy blur is clamped and editing a slider changes only the preview until saved', () => {
    localStorage.setItem('qiushui-background-effects', '{"blur":35,"controlBlur":-1,"transparency":12.6}');
    const original = {
        ...defaultBackgroundEffects,
        backgroundBlur: 32,
        controlBlur: 0,
        controlFade: 86,
        transparency: 13,
        animations: true,
        snowfall: false,
    };
    expect(readBackgroundEffects()).toEqual(original);
    const view = openBackground('blob:current');
    fireEvent.change(view.getByLabelText('背景模糊'), { target: { value: '8' } });
    expect(view.getByRole('img').style.getPropertyValue('--background-blur')).toBe('8px');
    fireEvent.click(view.getByText('取消'));
    expect(readBackgroundEffects()).toEqual(original);
    expect(view.onEffectsChange).not.toHaveBeenCalled();
    const next = openBackground('blob:current');
    fireEvent.change(next.getByLabelText('背景模糊'), { target: { value: '8' } });
    fireEvent.click(next.getByText('保存'));
    expect(readBackgroundEffects()).toEqual({ ...original, backgroundBlur: 8 });
    expect(next.onEffectsChange).toHaveBeenCalledWith(readBackgroundEffects());
    expect(saveCustomBackgroundBlob).not.toHaveBeenCalled();
});

test('snow previews locally and the global switch pauses it without losing the choice', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    localStorage.setItem('qiushui-background-effects', '{"animations":0,"snowfall":"false"}');
    const view = openBackground();
    const master = view.getByRole('switch', { name: '全局动画' });
    const snow = view.getByRole('switch', { name: '下雪效果' });
    const preview = view.getByRole('img');
    expect(master.getAttribute('aria-checked')).toBe('true');
    expect(snow.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(snow);
    expect(preview.hasAttribute('data-snow')).toBe(true);
    expect(preview.querySelector('canvas')).not.toBeNull();
    fireEvent.click(master);
    expect(snow.hasAttribute('disabled')).toBe(true);
    expect(preview.hasAttribute('data-snow')).toBe(false);
    expect(preview.querySelector('canvas')).toBeNull();
    expect(readBackgroundEffects()).toEqual(defaultBackgroundEffects);
    await act(async () => {
        fireEvent.click(view.getByText('保存'));
    });
    expect(readBackgroundEffects()).toEqual({
        ...defaultBackgroundEffects,
        animations: false,
        snowfall: true,
    });
    expect(saveCustomBackgroundBlob).not.toHaveBeenCalled();

    const next = openBackground();
    fireEvent.click(next.getByRole('switch', { name: '全局动画' }));
    expect(next.getByRole('img').hasAttribute('data-snow')).toBe(true);
    fireEvent.click(next.getByText('取消'));
    expect(readBackgroundEffects().animations).toBe(false);
});

test('the root, scroll behavior and snowfall respect both motion settings', async () => {
    localStorage.setItem('qiushui-background-effects', '{"animations":false,"snowfall":true}');
    const root = document.documentElement;
    const { result, unmount } = renderHook(useAppearancePreferences);
    await act(async () => {});
    expect(root.hasAttribute('data-reduced-motion')).toBe(true);
    expect(result.current.snowing).toBe(false);
    expect(scrollBehavior()).toBe('instant');
    act(() => result.current.setBackgroundEffects({ ...defaultBackgroundEffects, snowfall: true }));
    expect(root.hasAttribute('data-reduced-motion')).toBe(false);
    expect(result.current.snowing).toBe(true);
    expect(scrollBehavior()).toBe('smooth');
    expect(root.style.getPropertyValue('--control-blur')).toBe('22px');
    expect(result.current.snowing).toBe(true);
    unmount();

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    vi.spyOn(window, 'matchMedia').mockReturnValue({ ...media, matches: true });
    localStorage.setItem('qiushui-background-effects', '{"animations":true,"snowfall":true}');
    const reduced = renderHook(useAppearancePreferences);
    await act(async () => {});
    expect(root.hasAttribute('data-reduced-motion')).toBe(true);
    expect(reduced.result.current.snowing).toBe(false);
    expect(scrollBehavior('auto')).toBe('auto');
    reduced.unmount();
    expect(root.hasAttribute('data-reduced-motion')).toBe(false);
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
    expect(view.onEffectsChange).not.toHaveBeenCalled();
    expect(saveCustomBackgroundBlob).not.toHaveBeenCalled();
    await act(async () => {
        choose();
    });
    await act(async () => encode.mock.calls[1][0](image));
    expect(view.container.querySelector('img')?.src).toBe('blob:preview');
    fireEvent.click(view.getByText('取消'));
    expect(revoke).toHaveBeenCalledWith('blob:preview');
    expect(saveCustomBackgroundBlob).not.toHaveBeenCalled();
});

test('system mode is visibly selected and separate colors survive a reload without saving previews to history', async () => {
    const view = render(<ColorPreview />);
    await act(async () => {});
    const system = view.getByRole('radio', { name: '跟随系统' }) as HTMLInputElement;
    expect(system.checked).toBe(true);
    fireEvent.click(view.getByText('分别设置浅色与深色'));
    fireEvent.click(view.getByText('浅色配色'));
    fireEvent.click(view.getByText('未名蓝'));
    fireEvent.click(view.getByText('深色配色'));
    const hex = view.getByLabelText('十六进制色值');
    fireEvent.change(hex, { target: { value: '#112233' } });
    expect(view.getByText(/自动调整文字对比度/)).toBeTruthy();
    expect(localStorage.getItem('qiushui-treehole-recent-theme-colors')).toBeNull();
    fireEvent.click(view.getByText('保存'));
    expect(JSON.parse(localStorage.getItem('qiushui-treehole-recent-theme-colors')!)).toEqual(['#112233']);
    view.unmount();
    const reloaded = render(<ColorPreview />);
    await act(async () => {});
    expect((reloaded.getByLabelText('十六进制色值') as HTMLInputElement).value).toBe('#426489');
    fireEvent.click(reloaded.getByText('深色配色'));
    expect((reloaded.getByLabelText('十六进制色值') as HTMLInputElement).value).toBe('#112233');
    fireEvent.click(reloaded.getByText('恢复默认'));
    expect(reloaded.queryByText('深色配色')).toBeNull();
    fireEvent.click(reloaded.getByText('取消'));
    expect(JSON.parse(localStorage.getItem('qiushui-treehole-theme-color')!)).toEqual({
        light: '#426489',
        dark: '#112233',
    });
});
