import { redirectToTreeholeLogin } from '../api/account';
import { sessionToken } from '../api/transport';

// Called by the Capacitor App plugin. Respect cancel handlers
// (e.g. a save in progress) and navigate back through quoted posts before closing.
export function androidBack() {
    const dialog =
        document.querySelector<HTMLDialogElement>('dialog[open].image-lightbox, dialog[open]:focus-within') ??
        document.querySelector<HTMLDialogElement>('dialog[open]');
    if (dialog) {
        if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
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
    if (
        !document.querySelector(
            '.drawer-layer, .mobile-drawer-scrim, .popover:not([inert]), .notice[role="alert"]',
        )
    )
        return false;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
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
