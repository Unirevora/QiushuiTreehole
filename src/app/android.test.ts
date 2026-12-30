// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { redirectToTreeholeLogin } from '../api/account';
import { androidBack, prepareAndroid } from './android';

vi.mock('../api/account', () => ({ redirectToTreeholeLogin: vi.fn() }));

afterEach(() => {
    window.history.replaceState(null, '', '/');
    document.body.replaceChildren();
    vi.restoreAllMocks();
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
