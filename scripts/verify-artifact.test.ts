import { expect, it } from 'vitest';
import { verifyUserscript } from './verify-artifact';

const repository = 'test/fixture';
const url = `https://github.com/${repository}/releases/latest/download/QiushuiTreehole.user.js`;
const fixture = `// ==UserScript==
// @version  1.2.3
// @updateURL ${url}
// @downloadURL ${url}
// @match https://treehole.pku.edu.cn/ch/*
// @match https://treehole.pku.edu.cn/web/*
// @grant none
// @run-at document-start
// @noframes
// ==/UserScript==
const action = '正文和评论';`;

it('accepts reordered matches and CRLF metadata', () => {
    verifyUserscript(fixture.replaceAll('\n', '\r\n'), '1.2.3', repository);
});

it.each([
    ['1.2.3', '1.2.4'],
    ['@updateURL', '@downloadURL'],
    ['@noframes', '@unknown'],
    ['@grant none', '@grant none\n// @grant extra'],
    ['/web/*', '/other/*'],
    ['正文和评论', '缺失'],
    ['正文和评论', '正文和评论 二教 405 最后一排'],
])('rejects a malformed artifact replacing %s with %s', (from, to) => {
    expect(() => verifyUserscript(fixture.replace(from, to), '1.2.3', repository)).toThrow();
});
