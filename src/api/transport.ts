type Channel = 'api' | 'chapi';

interface ApiEnvelope<T> {
    success?: boolean;
    code?: number;
    message?: string;
    data: T;
}

/** Dispatched whenever a request comes back unauthorized, so the UI can offer a way back to login. */
export const AUTH_EXPIRED_EVENT = 'qiushui-treehole:auth-expired';

function notifyAuthExpired() {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
}

export function readCookie(name: string, cookies = document.cookie) {
    const prefix = `${encodeURIComponent(name)}=`;
    // Called for every comment participation snapshot. Avoid allocating a full cookie list.
    let start = 0;
    while (start < cookies.length) {
        const end = cookies.indexOf(';', start);
        if (cookies.startsWith(prefix, start)) {
            const raw = cookies.slice(start + prefix.length, end < 0 ? undefined : end);
            try {
                return raw.includes('%') ? decodeURIComponent(raw) : raw;
            } catch {
                return '';
            }
        }
        if (end < 0) break;
        start = end + 1;
        while (cookies[start] === ' ' || cookies[start] === '\t') start++;
    }
    return '';
}

export function getDeviceUuid() {
    let uuid = localStorage.getItem('pku-uuid');
    if (!uuid) {
        uuid = `Web_PKUHOLE_2.0.0_WEB_UUID_${crypto.randomUUID()}`;
        localStorage.setItem('pku-uuid', uuid);
    }
    return uuid;
}

export function sessionToken(channel: Channel, cookies = document.cookie) {
    return (channel === 'chapi' && localStorage.getItem('token')) || readCookie('pku_token', cookies);
}

function buildAuthHeaders(channel: Channel, initHeaders?: HeadersInit, body?: BodyInit | null) {
    const headers = new Headers(initHeaders);
    const cookies = document.cookie;
    const token = sessionToken(channel, cookies);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    headers.set('Uuid', getDeviceUuid());
    if (channel === 'chapi') {
        const xsrfToken = readCookie('XSRF-TOKEN', cookies);
        if (xsrfToken) headers.set('X-XSRF-TOKEN', xsrfToken);
        headers.set('userAgent', 'pku_web');
    }
    if (body && !(body instanceof FormData) && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }
    return headers;
}

const verificationRoutes: Record<number, string> = {
    40002: '/verification',
    40008: '/verification_user',
    40088: '/verification_user?type=1',
    40009: '/verification_slide_h5?computer=1',
    40099: '/verification_slide_h5?type=1&computer=1',
    40010: '/agreement?computer=1',
};

export function fetchWithSession(channel: Channel, path: string, init: RequestInit) {
    return fetch(`/${channel}${path}`, {
        ...init,
        headers: buildAuthHeaders(channel, init.headers, init.body),
        credentials: 'same-origin',
    });
}

export async function fetchAuthenticated(channel: Channel, path: string, init: RequestInit = {}) {
    const response = await fetchWithSession(channel, path, init);
    if (response.status === 401) {
        notifyAuthExpired();
        const error = new Error('登录状态已失效');
        error.name = 'AuthError';
        throw error;
    }
    return response;
}

async function fetchEnvelope<T>(channel: Channel, path: string, init: RequestInit) {
    const response = await fetchAuthenticated(channel, path, init);
    if (!response.ok) throw new Error(`请求失败 (${response.status})`);

    let result: ApiEnvelope<T>;
    try {
        result = (await response.json()) as ApiEnvelope<T>;
    } catch (error) {
        if (init.signal?.aborted || (error as Error)?.name === 'AbortError') throw error;
        throw new Error('服务器返回了无效响应');
    }
    if (!result || typeof result !== 'object' || Array.isArray(result)) {
        throw new Error('服务器返回了无效响应');
    }

    const route = result.code && verificationRoutes[result.code];
    if (route) {
        window.location.assign(route);
        throw new Error('正在前往安全验证');
    }
    return result;
}

function unwrapEnvelope<T>(channel: Channel, result: ApiEnvelope<T>) {
    if (result.success === false || (channel === 'chapi' && result.code && result.code !== 20000)) {
        throw new Error(result.message || '请求未成功');
    }
    return result.data;
}

export function request<T>(path: string, init: RequestInit = {}) {
    return fetchEnvelope<T>('api', path, init).then((result) => unwrapEnvelope('api', result));
}

export function chapiRequest<T>(path: string, init: RequestInit = {}) {
    return fetchEnvelope<T>('chapi', path, init).then((result) => unwrapEnvelope('chapi', result));
}

/** 返回完整信封，供需要自行判断业务码的接口使用（例如成绩查询的短信验证提示）。 */
export function requestEnvelope<T>(path: string, init: RequestInit = {}) {
    return fetchEnvelope<T>('api', path, init);
}
