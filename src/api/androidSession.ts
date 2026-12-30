import { fetchWithSession } from './transport';

// A passive check must never initiate a new login or redirect to a verification
// page over the official site's own flow. Only an authenticated account counts.
export async function confirmAndroidSession(signal: AbortSignal) {
    const response = await fetchWithSession('chapi', '/api/v3/users/info', {
        method: 'POST',
        body: '{}',
        cache: 'no-store',
        redirect: 'error',
        signal,
    });
    if (!response.ok) return false;
    const result = await response.json();
    if (
        result?.success === false ||
        (result?.code !== 20000 && !(result?.success === true && result.code == null))
    )
        return false;
    const uid = result.data?.uid;
    return (
        (typeof uid === 'string' || typeof uid === 'number') && !!String(uid).trim() && String(uid) !== '0'
    );
}
