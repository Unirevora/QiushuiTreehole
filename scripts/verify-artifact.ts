import { fileURLToPath } from 'node:url';

export function verifyUserscript(content: string, version: string, repository: string) {
    const header = /^\/\/ ==UserScript==\r?\n([\s\S]*?)^\/\/ ==\/UserScript==\r?$/m.exec(content)?.[1];
    if (!header) throw new Error('未找到用户脚本元数据');
    const fields = [...header.matchAll(/^\/\/ @(\S+)(?:[ \t]+(.*?))?\r?$/gm)];
    const requireField = (name: string, ...expected: string[]) => {
        const values = fields.filter(([, key]) => key === name).map(([, , value]) => value ?? '');
        if (values.length !== expected.length || expected.some((value) => !values.includes(value))) {
            throw new Error(
                `用户脚本 @${name} 应为 ${expected.join('、') || '无值'}，实际为 ${values.join('、') || '缺失'}`,
            );
        }
    };
    const url = `https://github.com/${repository}/releases/latest/download/QiushuiTreehole.user.js`;
    requireField('version', version);
    requireField('updateURL', url);
    requireField('downloadURL', url);
    requireField('match', 'https://treehole.pku.edu.cn/web/*', 'https://treehole.pku.edu.cn/ch/*');
    requireField('grant', 'none');
    requireField('run-at', 'document-start');
    requireField('noframes', '');
    if (!content.includes('正文和评论')) throw new Error('用户脚本缺少复制正文和评论功能');
    if (['刚刚抬头，今晚的月亮', '二教 405 最后一排', '学习与发展'].some((text) => content.includes(text))) {
        throw new Error('用户脚本仍包含本地演示数据');
    }
}

if (import.meta.main) {
    const root = new URL('../', import.meta.url);
    const read = (path: string) => Bun.file(fileURLToPath(new URL(path, root)));
    const { version } = await read('package.json').json();
    const artifact = read('dist/QiushuiTreehole.user.js');
    verifyUserscript(
        await artifact.text(),
        version,
        process.env.GITHUB_REPOSITORY || 'Unirevora/QiushuiTreehole',
    );
    console.log(`秋水 ${version} 用户脚本校验通过，${artifact.size} 字节`);
}
