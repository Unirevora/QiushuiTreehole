export type GitCommandResult = {
    exitCode: number;
    stderr: string;
    stdout: string;
};

export type RunGitCommand = (
    command: string[],
    options?: { allowFailure?: boolean; capture?: boolean },
) => Promise<GitCommandResult>;

export async function commitReleaseChanges(targetVersion: string, run: RunGitCommand): Promise<boolean> {
    console.log('[Git] 暂存 CHANGELOG.md');
    await run(['git', 'add', '--', 'CHANGELOG.md']);

    const stagedChanges = await run(['git', 'diff', '--cached', '--quiet'], {
        allowFailure: true,
        capture: true,
    });
    if (stagedChanges.exitCode === 0) {
        console.log('[Git] 暂存区没有改动，跳过发布提交');
        return false;
    }
    if (stagedChanges.exitCode !== 1) {
        throw new Error(
            `无法检查 Git 暂存区：${stagedChanges.stderr || stagedChanges.stdout || 'git diff 执行失败'}`,
        );
    }

    const message = `👷 ci: V${targetVersion}`;
    console.log(`[Git] 创建 GPG 签名提交：${message}`);
    const signed = await run(['git', 'commit', '-S', '-m', message], { allowFailure: true, capture: true });
    if (signed.exitCode !== 0) {
        throw new Error(
            `无法创建 GPG 签名提交：${signed.stderr || signed.stdout || 'git commit -S 执行失败'}。` +
                '发布提交必须带签名，请先修好签名配置后重试（git config user.signingkey、gpg --list-secret-keys）。',
        );
    }
    return true;
}

/**
 * Publishes the release commit before any GitHub Release is created. `gh release create`
 * tags the remote branch tip, so an unpushed commit would leave the tag behind the release.
 */
export async function pushReleaseCommit(run: RunGitCommand): Promise<string> {
    const branch = await run(['git', 'rev-parse', '--abbrev-ref', 'HEAD'], { capture: true });
    if (branch.stdout === 'HEAD') {
        throw new Error('当前处于分离 HEAD，无法推送发布提交');
    }
    const head = await run(['git', 'rev-parse', 'HEAD'], { capture: true });
    console.log(`[Git] 推送 ${branch.stdout} 到 origin`);
    await run(['git', 'push', 'origin', branch.stdout]);
    return head.stdout;
}
