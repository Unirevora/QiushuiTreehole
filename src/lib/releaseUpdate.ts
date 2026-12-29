const projectRepository = 'Unirevora/QiushuiTreehole';
export const projectUrl = `https://github.com/${projectRepository}`;
export const latestDownload = `${projectUrl}/releases/latest/download/QiushuiTreehole.user.js`;
const cacheKey = 'qiushui-release-check';
const cacheLifetime = 60 * 60 * 1000;

const versionPattern = /^(\d+)\.(\d+)\.(\d+)(-[0-9A-Za-z.-]+)?$/;
const releaseTagPattern = /^qiushui-v(\d+\.\d+\.\d+)$/;

function newerThanInstalled(latest: string, installed: string) {
    const latestParts = versionPattern.exec(latest);
    const installedParts = versionPattern.exec(installed);
    if (!latestParts || !installedParts) throw new Error('Invalid release version');
    for (let index = 1; index <= 3; index += 1) {
        const difference = Number(latestParts[index]) - Number(installedParts[index]);
        if (difference !== 0) return difference > 0;
    }
    return Boolean(installedParts[4]);
}

export function cachedVersion(installed: string): string | undefined {
    try {
        const cached = JSON.parse(localStorage.getItem(cacheKey) ?? 'null');
        const age = Date.now() - cached?.time;
        if (
            cached?.installed === installed &&
            age >= 0 &&
            age < cacheLifetime &&
            typeof cached.version === 'string' &&
            /^\d+\.\d+\.\d+$/.test(cached.version)
        )
            return cached.version;
    } catch {
        // Storage may be unavailable or contain an older format.
    }
}

async function readRelease(signal?: AbortSignal) {
    const deadline = (ms: number) => {
        const timeout = AbortSignal.timeout(ms);
        return signal && typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, timeout]) : timeout;
    };
    const options: RequestInit = { credentials: 'omit', cache: 'no-cache' };
    let failure = '无法连接更新服务';
    try {
        const response = await fetch(`https://api.github.com/repos/${projectRepository}/releases/latest`, {
            ...options,
            signal: deadline(12000),
        });
        if (response.ok) {
            const tag = (await response.json()).tag_name;
            const version = typeof tag === 'string' && releaseTagPattern.exec(tag)?.[1];
            if (version) return version;
        }
        if (response.status === 429 || response.headers.get('x-ratelimit-remaining') === '0') {
            failure = 'GitHub 请求次数已达上限';
        }
    } catch (error) {
        if (error instanceof DOMException && error.name === 'TimeoutError') failure = '检查更新超时';
    }
    signal?.throwIfAborted();

    // The main branch can already contain the next development version. Skip undated drafts.
    try {
        const response = await fetch(
            `https://raw.githubusercontent.com/${projectRepository}/main/CHANGELOG.md`,
            {
                ...options,
                signal: deadline(5000),
            },
        );
        if (response.ok) {
            const version = /^## \[(\d+\.\d+\.\d+)\] - \d{4}-\d{2}-\d{2}$/m.exec(await response.text())?.[1];
            if (version) return version;
        }
    } catch {
        // Report the primary failure when neither source is reachable.
    }
    signal?.throwIfAborted();
    throw new Error(failure);
}

export async function checkReleaseUpdate(installed: string, fresh = false, signal?: AbortSignal) {
    signal?.throwIfAborted();
    let version = fresh ? undefined : cachedVersion(installed);
    if (!version) {
        version = await readRelease(signal);
        signal?.throwIfAborted();
        try {
            localStorage.setItem(cacheKey, JSON.stringify({ installed, version, time: Date.now() }));
        } catch {
            // A failed cache write must not hide a successful check.
        }
    }
    return {
        version,
        installUrl: newerThanInstalled(version, installed) ? latestDownload : undefined,
    };
}
