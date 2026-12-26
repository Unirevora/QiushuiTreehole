// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { defaultBackgroundEffects, readBackgroundEffects } from '../../lib/backgroundEffects';
import { saveCustomBackgroundBlob } from '../../lib/backgroundStore';
import { BackgroundDialog } from './BackgroundDialog';
import { PreferenceNavigation } from './preferencePages';

vi.mock('../../lib/backgroundStore', () => ({ saveCustomBackgroundBlob: vi.fn(async () => null) }));

afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

function open(background: string | null = null) {
    const onChange = vi.fn();
    const onEffectsChange = vi.fn();
    const onClose = vi.fn();
    render(
        <PreferenceNavigation.Provider
            value={{ page: 'background', navigate: vi.fn(), previousHeight: { current: undefined } }}
        >
            <BackgroundDialog
                background={background}
                effects={readBackgroundEffects()}
                onChange={onChange}
                onEffectsChange={onEffectsChange}
                onClose={onClose}
            />
        </PreferenceNavigation.Provider>,
    );
    return { onChange, onEffectsChange, onClose, preview: screen.getByRole('img') };
}

const key = 'qiushui-background-effects';
function adjust(label: string, value: number) {
    fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });
}
async function save() {
    await act(async () => {
        fireEvent.click(screen.getByText('保存'));
    });
}

test('hides image-only settings without a wallpaper and keeps a manual glass adjustment distinct', () => {
    open();
    for (const label of ['水平位置', '垂直位置', '背景模糊', '背景淡化']) {
        expect(screen.queryByLabelText(label)).toBeNull();
    }
    const balanced = screen.getByRole('radio', { name: '均衡' }) as HTMLInputElement;
    expect(balanced.checked).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: '轻盈' }));
    expect(balanced.checked).toBe(false);
    adjust('控件不透明度', 33);
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
    fireEvent.click(balanced);
    expect(screen.getByRole('dialog').hasAttribute('data-dirty')).toBe(false);
    expect(localStorage.getItem(key)).toBeNull();
});

test('positions the wallpaper independently of glass presets and persists only on save', async () => {
    localStorage.setItem(key, '{"positionX":101,"positionY":-4,"snowDensity":"90","controlFade":23}');
    const { preview, onEffectsChange } = open('blob:wallpaper');
    expect(preview.style.getPropertyValue('--background-position')).toBe('100% 0%');
    expect((screen.getByLabelText('控件不透明度') as HTMLInputElement).value).toBe('23');
    adjust('水平位置', 15);
    adjust('垂直位置', 85);
    fireEvent.click(screen.getByRole('radio', { name: '清晰' }));
    expect(preview.style.getPropertyValue('--background-position')).toBe('15% 85%');
    expect(readBackgroundEffects().positionX).toBe(100);
    await save();
    expect(readBackgroundEffects()).toEqual({
        ...defaultBackgroundEffects,
        positionX: 15,
        positionY: 85,
        controlBlur: 6,
        controlFade: 96,
    });
    expect(onEffectsChange).toHaveBeenCalledWith(readBackgroundEffects());
    expect(saveCustomBackgroundBlob).not.toHaveBeenCalled();
});

test('keeps the snow caption and preserves density when global animation is paused', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const { preview } = open('blob:wallpaper');
    const snow = screen.getByRole('switch', { name: '下雪效果' });
    expect(snow.querySelector('small[aria-hidden="true"]')?.textContent).toBe('雪！真实的魔法！');
    fireEvent.click(snow);
    adjust('飘雪密度', 0);
    expect(preview.querySelector('canvas')).toBeNull();
    adjust('飘雪密度', 83);
    expect(preview.querySelector('canvas')).toBeTruthy();
    const master = screen.getByRole('switch', { name: '全局动画' });
    fireEvent.click(master);
    expect(preview.querySelector('canvas')).toBeNull();
    expect(screen.getByLabelText('飘雪密度').hasAttribute('disabled')).toBe(true);
    expect(screen.getByLabelText('飘雪密度数值').hasAttribute('disabled')).toBe(true);
    fireEvent.click(master);
    expect(preview.querySelector('canvas')).toBeTruthy();
    await save();
    expect(readBackgroundEffects()).toEqual({
        ...defaultBackgroundEffects,
        snowfall: true,
        snowDensity: 83,
    });
});

test.each(['恢复默认', '移除背景'])(
    '%s requires an explicit save to remove an existing image',
    async (action) => {
        localStorage.setItem(key, '{"controlBlur":7}');
        const { preview, onChange, onClose } = open('blob:wallpaper');
        fireEvent.click(screen.getByText(action));
        expect(preview.querySelector('img')).toBeNull();
        expect(screen.getByText(/才会移除原背景/)).toBeTruthy();
        expect(screen.getByRole('button', { name: /切换偏好/ }).hasAttribute('disabled')).toBe(true);
        fireEvent.click(screen.getByRole('dialog'));
        expect(onClose).not.toHaveBeenCalled();
        expect(saveCustomBackgroundBlob).not.toHaveBeenCalled();
        expect(readBackgroundEffects().controlBlur).toBe(7);
        await save();
        expect(saveCustomBackgroundBlob).toHaveBeenCalledWith(null);
        expect(onChange).toHaveBeenCalledWith(null);
        expect(readBackgroundEffects().controlBlur).toBe(action === '恢复默认' ? 22 : 7);
    },
);

test.each([null, 'blob:original'])(
    'discarding a temporary upload releases only the preview (%s)',
    async (saved) => {
        vi.stubGlobal('createImageBitmap', async () => ({ width: 800, height: 600, close: vi.fn() }));
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
            fillRect: vi.fn(),
            drawImage: vi.fn(),
        } as unknown as CanvasRenderingContext2D);
        vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => {
            done(new Blob(['image'], { type: 'image/webp' }));
        });
        vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:draft');
        const revoke = vi.spyOn(URL, 'revokeObjectURL');
        const { preview, onChange } = open(saved);
        await act(async () => {
            fireEvent.change(screen.getByLabelText(saved ? '更换图片' : '选择图片'), {
                target: { files: [new File(['test'], 'wallpaper.jpg', { type: 'image/jpeg' })] },
            });
        });
        expect(preview.querySelector('img')?.src).toBe('blob:draft');
        fireEvent.click(screen.getByText(saved ? '恢复默认' : '移除背景'));
        expect(preview.querySelector('img')).toBeNull();
        expect(revoke.mock.calls).toEqual([['blob:draft']]);
        expect(screen.getByRole('dialog').hasAttribute('data-dirty')).toBe(Boolean(saved));
        fireEvent.click(screen.getByText('取消'));
        expect(onChange).not.toHaveBeenCalled();
        expect(saveCustomBackgroundBlob).not.toHaveBeenCalled();
    },
);
