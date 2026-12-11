const projectRepository = 'Unirevora/QiushuiTreehole';
export const projectUrl = `https://github.com/${projectRepository}`;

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

export async function checkReleaseUpdate(installed: string) {
    const response = await fetch(`https://api.github.com/repos/${projectRepository}/releases/latest`, {
        credentials: 'omit',
        cache: 'no-cache',
        signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Could not read latest release');

    const { tag_name: tag } = (await response.json()) as { tag_name?: unknown };
    const version = typeof tag === 'string' ? releaseTagPattern.exec(tag)?.[1] : undefined;
    if (!version) throw new Error('Invalid release tag');
    return {
        version,
        installUrl: newerThanInstalled(version, installed)
            ? `${projectUrl}/releases/download/${tag}/QiushuiTreehole.user.js`
            : undefined,
    };
}
