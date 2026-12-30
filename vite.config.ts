import { defaultExclude, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import monkey from 'vite-plugin-monkey';
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import packageMetadata from './package.json' with { type: 'json' };

const isUserscript = process.env.QIUSHUI_TREEHOLE === '1';
const { version } = packageMetadata;
const repository = 'https://github.com/Unirevora/QiushuiTreehole';
const updateUrl = `${repository}/releases/latest/download/QiushuiTreehole.user.js`;
const emblem = readFileSync(new URL('./src/assets/PKU.svg', import.meta.url));
const icon = `data:image/svg+xml;base64,${emblem.toString('base64')}`;
const componentTests = ['**/*.{test,spec}.tsx'];
// Vitest 4 can batch files in a single VM when only one worker is available.
const customWorkers =
    process.env.VITEST_MAX_WORKERS ||
    process.argv.some((arg) => /^--(?:no-)?(?:max-?workers|file-?parallelism)/i.test(arg));
const maxWorkers = customWorkers ? undefined : Math.min(8, availableParallelism());

export default defineConfig(({ command, mode }) => ({
    ...(mode === 'android' && { root: 'android', publicDir: false }),
    define: {
        __APP_VERSION__: JSON.stringify(version),
        __PUBLIC_USERSCRIPT__: JSON.stringify((isUserscript || mode === 'android') && command === 'build'),
    },
    build: {
        minify: 'oxc',
        // The responsive test page and benchmarks are never entry points in either public build.
        ...(mode === 'browser' &&
            !isUserscript && {
                rolldownOptions: { input: ['index.html', 'scripts/browser.html'] },
            }),
    },
    plugins: [
        react(),
        ...(isUserscript
            ? [
                  monkey({
                      entry: 'src/main.tsx',
                      userscript: {
                          name: '秋水',
                          namespace: 'https://treehole.pku.edu.cn/',
                          version,
                          description: '为北大树洞打造的现代化第三方界面',
                          icon,
                          author: 'Unirevora',
                          supportURL: `${repository}/issues`,
                          downloadURL: updateUrl,
                          updateURL: updateUrl,
                          match: ['https://treehole.pku.edu.cn/web/*', 'https://treehole.pku.edu.cn/ch/*'],
                          'run-at': 'document-start',
                          grant: 'none',
                          noframes: true,
                          source: repository,
                      },
                      build: {
                          fileName: 'QiushuiTreehole.user.js',
                      },
                  }),
              ]
            : []),
    ],
    server: {
        host: '127.0.0.1',
        port: 5173,
    },
    test: {
        setupFiles: ['./src/test/setup.ts'],
        allowOnly: false,
        maxWorkers,
        projects: [
            // Reuse the jsdom runtime while giving each component file its own VM and document.
            {
                extends: true,
                test: {
                    name: 'components',
                    pool: maxWorkers && maxWorkers > 1 ? 'vmThreads' : 'threads',
                    include: componentTests,
                },
            },
            // Keep native Node globals and getter exceptions in non-JSX tests.
            {
                extends: true,
                test: { name: 'logic', pool: 'threads', exclude: [...defaultExclude, ...componentTests] },
            },
        ],
    },
}));
