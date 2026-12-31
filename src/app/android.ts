import { redirectToTreeholeLogin } from '../api/account';
import { sessionToken } from '../api/transport';

type Insets = { top: number; keyboard?: boolean };
export interface AndroidBars {
    getInsets(): Promise<Insets>;
    addListener(event: 'insetsChanged', update: (insets: Insets) => void): Promise<unknown>;
    setTheme(options: { dark: boolean; surface: string }): Promise<void>;
}

export function connectSystemBars(bars: AndroidBars) {
    const root = document.documentElement;
    const update = ({ top, keyboard = false }: Insets) => {
        root.style.setProperty('--status-bar-height', `${top / window.devicePixelRatio}px`);
        // Native margins already exclude the IME. Only release the floating bar's space.
        root.toggleAttribute('data-ime', keyboard);
    };
    // Re-read the current inset after a login reload. A rotation may race that first read.
    let receivedChange = false;
    void bars.addListener('insetsChanged', (insets) => {
        receivedChange = true;
        update(insets);
    });
    void bars.getInsets().then((insets) => {
        if (!receivedChange) update(insets);
    });
    const applyTheme = () => {
        void bars.setTheme({
            dark: root.dataset.treeholeTheme === 'dark',
            surface: getComputedStyle(root).getPropertyValue('--page').trim(),
        });
    };
    const observer = new MutationObserver(applyTheme);
    observer.observe(root, { attributes: true, attributeFilter: ['data-treehole-theme'] });
    applyTheme();
    return observer;
}

// Called by the Capacitor App plugin. Respect cancel handlers
// (e.g. a save in progress) and navigate back through quoted posts before closing.
export function androidBack() {
    const dialog =
        document.querySelector<HTMLDialogElement>('dialog[open].image-lightbox, dialog[open]:focus-within') ??
        document.querySelector<HTMLDialogElement>('dialog[open]');
    const escape = (target: EventTarget) =>
        target.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
    if (dialog) {
        // Dispatch from the focused control so local Escape handlers can consume the
        // gesture (picker, numeric edit, search) before the dialog receives cancel.
        const target =
            dialog.querySelector('.dropdown-select-menu, .theme-picker-trigger[aria-expanded=true]') ??
            (dialog.contains(document.activeElement) ? document.activeElement : null);
        if (target && !escape(target)) return true;
        if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
        return true;
    }
    const layer = document.querySelector('.drawer-layer:not([hidden])');
    const menu = [...(layer ?? document).querySelectorAll('.popover')].find(
        (item) => !item.closest('[inert], [hidden]'),
    );
    if (menu) {
        escape(menu);
        return true;
    }
    const previous = document.querySelector<HTMLButtonElement>('.comments-layer .discussion-back');
    if (previous) {
        previous.click();
        return true;
    }
    if (document.querySelector('#recent-searches') && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
        return true;
    }
    if (!layer && !document.querySelector('.mobile-drawer-scrim, .notice[role="alert"]')) return false;
    escape(document);
    return true;
}

export function prepareAndroid(root: HTMLElement) {
    if (sessionToken('chapi')) return true;
    const login = document.querySelector<HTMLTemplateElement>('#android-login')!;
    root.replaceChildren(login.content);
    if (window.location.hash === '#login-return') {
        root.querySelector<HTMLElement>('[role="alert"]')!.hidden = false;
    }
    root.querySelector('button')!.addEventListener('click', redirectToTreeholeLogin);
    return false;
}
