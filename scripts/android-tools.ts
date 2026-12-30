import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

const google = 'https://dl.google.com/android/repository/';
const zulu = 'zulu21.54.201-ca-jdk21.0.13.1-win_x64';

export function run(command: string, ...args: string[]) {
    // Bun 1.2.20 on Windows otherwise uses the environment from process startup.
    const result = Bun.spawnSync([command, ...args], {
        env: { ...process.env },
        stdout: 'inherit',
        stderr: 'inherit',
    });
    if (!result.success) throw new Error(command + ' 执行失败，退出码 ' + result.exitCode);
}

export async function sha256(path: string) {
    const hash = createHash('sha256');
    for await (const bytes of Bun.file(path).stream()) hash.update(bytes);
    return hash.digest('hex');
}

// Extract into a fresh directory only after checking the pinned digest. Never modify an existing SDK.
async function install(
    local: string,
    folder: string,
    root: string,
    url: string,
    digest: string,
    nameOnDisk = root,
) {
    const destination = join(local, folder, nameOnDisk);
    if (existsSync(destination)) throw new Error('工具目录不完整，请检查 ' + destination);
    const staging = mkdtempSync(join(local, 'setup-'));
    try {
        const name = new URL(url).pathname.split('/').pop()!;
        const cached = join(local, name);
        const archive = existsSync(cached) ? cached : join(staging, name);
        if (!existsSync(archive)) {
            console.log('下载 ' + name);
            run(
                'curl.exe',
                '--fail',
                '--location',
                '--proto',
                '=https',
                '--retry',
                '2',
                '--output',
                archive,
                url,
            );
        }
        if ((await sha256(archive)) !== digest) throw new Error('下载校验失败，未解压 ' + archive);
        run('tar.exe', '-xf', archive, '-C', staging);
        mkdirSync(dirname(destination), { recursive: true });
        renameSync(join(staging, root), destination);
        return destination;
    } finally {
        rmSync(staging, { recursive: true, force: true });
    }
}

function usableJdk(path: string) {
    const release = join(path, 'release');
    return (
        existsSync(release) &&
        /^JAVA_VERSION="21[."]/m.test(readFileSync(release, 'utf8')) &&
        ['java', 'javac', 'jar', 'keytool'].every((tool) => existsSync(join(path, 'bin', tool + '.exe')))
    );
}

export async function androidTools(local: string) {
    mkdirSync(local, { recursive: true });
    const homeFile = join(local, 'java-home.txt');
    const javac = Bun.which('javac.exe');
    const jdk =
        [
            process.env.JAVA_HOME,
            existsSync(homeFile) && readFileSync(homeFile, 'utf8').trim(),
            javac && dirname(dirname(javac)),
            join(process.env.ProgramFiles || 'C:/Program Files', 'Android/Android Studio/jbr'),
            join(local, 'jdk', zulu),
        ].find((path): path is string => !!path && usableJdk(path)) ??
        (await install(
            local,
            'jdk',
            zulu,
            'https://cdn.azul.com/zulu/bin/' + zulu + '.zip',
            '14e7a0395df4f09b508d50aa65a858650d59eb8d2221df57b4742d0830f3a3a0',
        ));
    const sdk =
        [
            process.env.ANDROID_HOME,
            process.env.ANDROID_SDK_ROOT,
            process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Android/Sdk'),
        ].find(
            (path): path is string =>
                !!path &&
                existsSync(join(path, 'platforms/android-35/android.jar')) &&
                existsSync(join(path, 'build-tools/35.0.0/lib/apksigner.jar')),
        ) ?? join(local, 'sdk');
    if (!existsSync(join(sdk, 'platforms/android-35/android.jar'))) {
        await install(
            local,
            'sdk/platforms',
            'android-35',
            google + 'platform-35_r02.zip',
            '0988cacad01b38a18a47bac14a0695f246bc76c1b06c0eeb8eb0dc825ab0c8e0',
        );
    }
    if (!existsSync(join(sdk, 'build-tools/35.0.0/lib/apksigner.jar'))) {
        await install(
            local,
            'sdk/build-tools',
            'android-15',
            google + 'build-tools_r35_windows.zip',
            '5753c679a1b90bcf6fbc9945a2ce39dfb9e74f1df0831a1e1866ae5b594326f0',
            '35.0.0',
        );
    }
    return { jdk, sdk, tools: join(sdk, 'build-tools/35.0.0') };
}
