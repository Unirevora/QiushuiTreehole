import type { PostingIdentity } from '../types';
import { isDemo } from './demo';
import { chapiRequest, getDeviceUuid } from './transport';

export interface TreeholeAccount {
    uid: string | null;
    leafBalance: number | null;
}

export async function fetchTreeholeAccount(signal?: AbortSignal): Promise<TreeholeAccount> {
    if (isDemo) return { uid: '本地预览', leafBalance: 128 };
    const data = await chapiRequest<{ uid?: number | string; leaf_balance?: number | string } | undefined>(
        '/api/v3/users/info',
        { method: 'POST', body: '{}', signal },
    );
    const uid = typeof data?.uid === 'string' || typeof data?.uid === 'number' ? String(data.uid).trim() : '';
    const rawBalance = data?.leaf_balance;
    const balance =
        typeof rawBalance === 'number' || (typeof rawBalance === 'string' && rawBalance.trim())
            ? Number(rawBalance)
            : NaN;
    return { uid: uid || null, leafBalance: Number.isFinite(balance) ? balance : null };
}

export async function logoutTreehole() {
    if (isDemo) return;
    await chapiRequest('/api/logout', { method: 'POST', body: '{}' });
    for (const key of ['token', 'expires_in', 'pku-uuid']) localStorage.removeItem(key);
    for (const name of ['pku_token', 'pku_expires_in', 'pku_uid']) {
        document.cookie = `${name}=; Max-Age=0; Path=/`;
    }
    window.location.assign(treeholeLoginUrl());
}

function treeholeLoginUrl() {
    // Android keeps the official entry point available to complete sign-in and verification.
    if (import.meta.env.MODE === 'android') return '/web/';
    const query = new URLSearchParams({ version: '3', uuid: getDeviceUuid(), plat: 'web' });
    return `/chapi/redirect_iaaa_login?${query}`;
}

/** Sends the browser back through the IAAA login flow without clearing the current session. */
export function redirectToTreeholeLogin() {
    if (isDemo) return false;
    window.location.assign(treeholeLoginUrl());
    return true;
}

export async function fetchPostingIdentities(signal?: AbortSignal): Promise<PostingIdentity[]> {
    if (isDemo)
        return [
            { id: 4762, exclusive_id: 'Arthals', audit_status: 'approved' },
            { id: 4763, exclusive_id: '湖畔拾叶', audit_status: 'approved' },
        ];
    const payload = await chapiRequest<{ list?: PostingIdentity[] }>('/api/v3/exclusive_id/list', { signal });
    return (payload.list ?? []).filter((identity) => identity.audit_status === 'approved');
}

export async function authorizeIdentityLabels() {
    if (isDemo) return;
    await chapiRequest<unknown>('/api/v3/auth/baseinfo');
}
