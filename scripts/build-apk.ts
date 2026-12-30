import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { androidTools, run, sha256 } from './android-tools';

if (process.platform !== 'win32' || process.arch !== 'x64') throw new Error('一键构建支持 Windows x64');
const root = resolve(import.meta.dir, '..');
const local = join(root, '.android-local');
const out = join(root, 'dist-android');
const bun = process.execPath;
const node = Bun.which('node');
if (!node) throw new Error('Capacitor CLI 需要 Node.js 20+');

console.log('1/4 准备 Android 工具和依赖');
const { jdk, sdk, tools } = await androidTools(local);
const java = join(jdk, 'bin/java.exe');
Object.assign(process.env, {
    JAVA_HOME: jdk,
    ANDROID_HOME: sdk,
    ANDROID_SDK_ROOT: sdk,
    QIUSHUI_TREEHOLE: '0',
    GRADLE_USER_HOME: join(local, 'gradle'),
    ANDROID_USER_HOME: join(local, 'android-user'),
});
process.chdir(root);
run(bun, 'install', '--frozen-lockfile');
process.chdir('android');
run(bun, 'install', '--frozen-lockfile');

console.log('2/4 构建并同步 Capacitor 前端');
process.chdir(root);
run(bun, 'run', 'tsc', '-p', 'android/tsconfig.json');
run(bun, 'run', 'test', 'src/app/android', 'src/api/transport.test.ts');
run(bun, 'run', 'vite', 'build', '--mode', 'android', '--outDir', 'www');
for (const license of ['source-han-sans-OFL.txt', 'source-han-serif-OFL.txt']) {
    copyFileSync(join('src/assets/fonts', license), join('android/www', license));
}
copyFileSync('LICENSE', 'android/www/LICENSE.txt');
process.chdir('android');
run(node, 'node_modules/@capacitor/cli/bin/capacitor', 'sync', 'android');
run(
    bun,
    'build',
    '../src/app/androidAutoLogin.ts',
    '--target=browser',
    '--format=iife',
    '--minify',
    '--outfile',
    'native/app/src/main/assets/auto-login.js',
);

console.log('3/4 运行 Android 测试并打包');
process.chdir('native');
run(
    java,
    '-classpath',
    'gradle/wrapper/gradle-wrapper.jar',
    'org.gradle.wrapper.GradleWrapperMain',
    '--console=plain',
    '--max-workers=6',
    '--quiet',
    ':app:testReleaseUnitTest',
    ':app:assembleRelease',
);

console.log('4/4 签名并校验 APK');
const key = join(local, 'preview.p12');
const pass = join(local, 'preview.pass');
if (existsSync(key) !== existsSync(pass))
    throw new Error('本地签名文件不完整，请恢复原来的 preview.p12 和 preview.pass');
if (!existsSync(key)) {
    writeFileSync(pass, randomBytes(32).toString('hex'), { flag: 'wx' });
    run(
        join(jdk, 'bin/keytool.exe'),
        '-genkeypair',
        '-keystore',
        key,
        '-storetype',
        'PKCS12',
        '-storepass:file',
        pass,
        '-alias',
        'preview',
        '-keyalg',
        'RSA',
        '-keysize',
        '3072',
        '-validity',
        '10000',
        '-dname',
        'CN=Qiushui Local Preview',
    );
}
const apk = join(out, 'QiushuiTreehole.apk');
const temp = mkdtempSync(join(local, 'sign-'));
const staged = join(temp, 'signed.apk');
const signer = join(tools, 'lib/apksigner.jar');
try {
    run(
        java,
        '-jar',
        signer,
        'sign',
        '--ks',
        key,
        '--ks-pass',
        'file:' + pass,
        '--v4-signing-enabled',
        'false',
        '--out',
        staged,
        'app/build/outputs/apk/release/app-release-unsigned.apk',
    );
    run(java, '-jar', signer, 'verify', '--print-certs', staged);
    run(join(tools, 'zipalign.exe'), '-c', '4', staged);
    mkdirSync(out, { recursive: true });
    renameSync(staged, apk);
    console.log(apk, '\nSHA-256', await sha256(apk));
} finally {
    rmSync(temp, { recursive: true, force: true });
}
