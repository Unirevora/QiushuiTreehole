import { describe, expect, test } from 'vitest';
import {
    commitReleaseChanges,
    pushReleaseCommit,
    type GitCommandResult,
    type RunGitCommand,
} from './release-git';

const success: GitCommandResult = { exitCode: 0, stderr: '', stdout: '' };

describe('release git workflow', () => {
    test('commits the changelog and existing staged changes with a GPG signature', async () => {
        const calls: Parameters<RunGitCommand>[] = [];
        const run: RunGitCommand = async (...parameters) => {
            calls.push(parameters);
            if (parameters[0][1] === 'diff') {
                return { ...success, exitCode: 1 };
            }
            return success;
        };

        await expect(commitReleaseChanges('1.2.3', run)).resolves.toBe(true);
        expect(calls).toEqual([
            [['git', 'add', '--', 'CHANGELOG.md']],
            [['git', 'diff', '--cached', '--quiet'], { allowFailure: true, capture: true }],
            [['git', 'commit', '-S', '-m', '👷 ci: V1.2.3'], { allowFailure: true, capture: true }],
        ]);
    });

    test('refuses to publish an unsigned release commit', async () => {
        const calls: Parameters<RunGitCommand>[] = [];
        const run: RunGitCommand = async (...parameters) => {
            calls.push(parameters);
            if (parameters[0][1] === 'diff') return { ...success, exitCode: 1 };
            if (parameters[0][1] === 'commit' && parameters[0].includes('-S')) {
                return { exitCode: 128, stderr: 'error: cannot run gpg', stdout: '' };
            }
            return success;
        };

        await expect(commitReleaseChanges('1.2.3', run)).rejects.toThrow(
            '无法创建 GPG 签名提交：error: cannot run gpg',
        );
        expect(calls).toHaveLength(3);
        expect(calls.some(([command]) => command[1] === 'commit' && !command.includes('-S'))).toBe(false);
    });

    test('does not create an empty release commit', async () => {
        const calls: Parameters<RunGitCommand>[] = [];
        const run: RunGitCommand = async (...parameters) => {
            calls.push(parameters);
            return success;
        };

        await expect(commitReleaseChanges('1.2.3', run)).resolves.toBe(false);
        expect(calls).toHaveLength(2);
    });

    test('reports failures while inspecting the index', async () => {
        const run: RunGitCommand = async (command) =>
            command[1] === 'diff' ? { exitCode: 128, stderr: 'bad index', stdout: '' } : success;

        await expect(commitReleaseChanges('1.2.3', run)).rejects.toThrow('无法检查 Git 暂存区：bad index');
    });

    test('pushes the release commit and returns its sha', async () => {
        const calls: Parameters<RunGitCommand>[] = [];
        const run: RunGitCommand = async (...parameters) => {
            calls.push(parameters);
            if (parameters[0][1] === 'rev-parse' && parameters[0].includes('--abbrev-ref')) {
                return { ...success, stdout: 'main' };
            }
            if (parameters[0][1] === 'rev-parse') return { ...success, stdout: 'abc123' };
            return success;
        };

        await expect(pushReleaseCommit(run)).resolves.toBe('abc123');
        expect(calls.at(-1)).toEqual([['git', 'push', 'origin', 'main']]);
    });

    test('refuses to push from a detached HEAD', async () => {
        const run: RunGitCommand = async (command) =>
            command.includes('--abbrev-ref') ? { ...success, stdout: 'HEAD' } : success;

        await expect(pushReleaseCommit(run)).rejects.toThrow('当前处于分离 HEAD，无法推送发布提交');
    });
});
