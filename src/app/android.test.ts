// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { redirectToTreeholeLogin } from '../api/account';
import { wallpaperSize } from '../features/settings/useBackgroundImageDraft';
import { androidBack, connectSystemBars, prepareAndroid } from './android';

vi.mock('../api/account', () => ({ redirectToTreeholeLogin: vi.fn() }));

afterEach(() => {
    window.history.replaceState(null, '', '/');
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
});

it('keeps the latest cutout after login reloads and tracks the actual theme including previews', async () => {
    const root = document.documentElement;
    vi.stubGlobal('devicePixelRatio', 3);
    root.style.setProperty('--page', '#f7f3ee');
    const setTheme = vi.fn().mockResolvedValue(undefined);
    let rotate!: (insets: { top: number; keyboard?: boolean }) => void;
    const observer = connectSystemBars({
        setTheme,
        getInsets: async () => ({ top: 96 }),
        addListener: async (_, callback) => {
            rotate = callback;
        },
    });
    try {
        expect(setTheme).toHaveBeenCalledWith({ dark: false, surface: '#f7f3ee' });
        rotate({ top: 72, keyboard: true });
        await Promise.resolve();
        expect(root.style.getPropertyValue('--status-bar-height')).toBe('24px');
        expect(root.hasAttribute('data-ime')).toBe(true);
        rotate({ top: 0 });
        expect(root.hasAttribute('data-ime')).toBe(false);
        expect(root.style.getPropertyValue('--status-bar-height')).toBe('0px');
        root.style.setProperty('--page', '#1d1917');
        root.dataset.treeholeTheme = 'dark';
        await Promise.resolve();
        expect(setTheme).toHaveBeenLastCalledWith({ dark: true, surface: '#1d1917' });
        expect(setTheme).toHaveBeenCalledTimes(2);
    } finally {
        observer.disconnect();
        root.removeAttribute('data-ime');
        delete root.dataset.treeholeTheme;
        root.style.removeProperty('--page');
        root.style.removeProperty('--status-bar-height');
    }
});

it('preserves phone wallpaper detail without upscaling or allocating an unbounded canvas', () => {
    expect(wallpaperSize(1440, 3120, true)).toEqual({ width: 1440, height: 3120 });
    expect(wallpaperSize(4000, 8000, true)).toEqual({ width: 1600, height: 3200 });
    expect(wallpaperSize(640, 480, true)).toEqual({ width: 640, height: 480 });
    expect(wallpaperSize(8000, 8000, true)).toEqual({ width: 2449, height: 2449 });
    expect(wallpaperSize(4000, 8000, false)).toEqual({ width: 800, height: 1600 });
});

it('starts with a clear Android wallpaper and respects saved blur independently of glass', async () => {
    vi.stubEnv('MODE', 'android');
    const { readBackgroundEffects, backgroundStyle } = await import('../lib/backgroundEffects');
    const defaults = readBackgroundEffects();
    expect(defaults.backgroundBlur).toBe(0);
    expect(backgroundStyle(defaults)).toMatchObject({ '--background-blur': '0px', '--control-blur': '22px' });
    localStorage.setItem('qiushui-background-effects', '{"backgroundBlur":5}');
    expect(readBackgroundEffects().backgroundBlur).toBe(5);
});

it('explains an incomplete manual return instead of silently restarting login', () => {
    window.history.replaceState(null, '', '/web/?qiushui_android=1#login-return');
    document.body.innerHTML =
        '<template id="android-login"><p hidden role="alert"></p><button>登录</button></template><main></main>';
    const root = document.querySelector('main')!;
    expect(prepareAndroid(root)).toBe(false);
    expect(root.querySelector<HTMLElement>('[role="alert"]')!.hidden).toBe(false);
    expect(redirectToTreeholeLogin).not.toHaveBeenCalled();
});

it('waits for a tap before logging in and accepts either existing session source', () => {
    const cookies = vi.spyOn(document, 'cookie', 'get').mockReturnValue('');
    document.body.innerHTML = '<template id="android-login"><button>登录</button></template><main></main>';
    const root = document.querySelector('main')!;
    expect(prepareAndroid(root)).toBe(false);
    expect(redirectToTreeholeLogin).not.toHaveBeenCalled();
    root.querySelector('button')!.click();
    expect(redirectToTreeholeLogin).toHaveBeenCalledOnce();
    cookies.mockReturnValue('pku_token=example');
    expect(prepareAndroid(root)).toBe(true);
    cookies.mockReturnValue('');
    localStorage.setItem('token', 'example');
    expect(prepareAndroid(root)).toBe(true);
});

it('lets Android background the feed when only the hidden account menu exists', () => {
    document.body.innerHTML = '<div class="popover account-popover" inert></div>';
    expect(androidBack()).toBe(false);
    document.querySelector('div')!.removeAttribute('inert');
    const key = vi.fn();
    document.addEventListener('keydown', key, { once: true });
    expect(androidBack()).toBe(true);
    expect(key).toHaveBeenCalledWith(expect.objectContaining({ key: 'Escape' }));
});

it('dismisses the foreground menu before navigating back, ignoring a stowed composer', () => {
    document.body.innerHTML =
        '<div class="drawer-layer" hidden><div class="popover"></div></div>' +
        '<div class="drawer-layer comments-layer"><button class="discussion-back"></button><div class="popover"></div></div>';
    const previous = vi.fn();
    document.querySelector('button')!.onclick = previous;
    const menu = document.querySelector('.comments-layer .popover')!;
    menu.addEventListener('keydown', () => menu.remove(), { once: true });
    expect(androidBack()).toBe(true);
    expect(menu.isConnected).toBe(false);
    expect(previous).not.toHaveBeenCalled();
    expect(androidBack()).toBe(true);
    expect(previous).toHaveBeenCalledOnce();
    document.querySelector('.comments-layer')!.remove();
    expect(androidBack()).toBe(false);
});

it('honors a blocked cancel and returns to the quoted source before dismissing the sheet', () => {
    document.body.innerHTML =
        '<div class="comments-layer"><button class="discussion-back"></button></div><dialog open></dialog>';
    const dialog = document.querySelector('dialog')!;
    const previous = vi.fn();
    document.querySelector('button')!.onclick = previous;
    dialog.addEventListener('cancel', (event) => event.preventDefault(), { once: true });
    expect(androidBack()).toBe(true);
    expect(dialog.open).toBe(true);
    expect(androidBack()).toBe(true);
    expect(dialog.open).toBe(false);
    expect(previous).not.toHaveBeenCalled();
    expect(androidBack()).toBe(true);
    expect(previous).toHaveBeenCalledOnce();
});
