// Both entry points use the same checks. Builds write to separate directories.
const stages = [
    ['format:check', 'lint', 'typecheck', 'test'],
    ['build:browser', 'build:userscript'],
    ['verify-artifact'],
] as const;
type Task = (typeof stages)[number][number];

export async function runChecks(build: boolean, run: (task: Task) => Promise<number>) {
    for (const tasks of stages) {
        const results = await Promise.allSettled(tasks.map(run));
        const failed = results.flatMap((result, index) => {
            const task = tasks[index];
            if (result.status === 'rejected') return [`${task}（${result.reason}）`];
            return result.value === 0 ? [] : [task];
        });
        if (failed.length) throw new Error(`未通过：${failed.join('、')}`);
        if (!build) return;
    }
}

async function runTask(task: Task) {
    const start = performance.now();
    // Standalone build:userscript runs tsc first. It has just passed in the check stage.
    const userscript = task === 'build:userscript';
    const script = task === 'verify-artifact' ? 'scripts/verify-artifact.ts' : task;
    const args = userscript ? ['vite', 'build'] : [script];
    const child = Bun.spawn([process.execPath, 'run', ...args], {
        env: { ...process.env, QIUSHUI_TREEHOLE: userscript ? '1' : '0' },
        stdout: 'pipe',
        stderr: 'pipe',
    });
    // Drain both pipes concurrently and keep output from parallel tasks together.
    const [code, out, err] = await Promise.all([
        child.exited,
        new Response(child.stdout).text(),
        new Response(child.stderr).text(),
    ]);
    console.log(
        `\n[${task}] ${code === 0 ? '通过' : '失败'} · ${((performance.now() - start) / 1000).toFixed(2)} s`,
    );
    if (err) process.stderr.write(err);
    if (out) process.stdout.write(out);
    return code;
}

if (import.meta.main) {
    const args = process.argv.slice(2);
    if (args.length > 1 || (args.length && args[0] !== '--build'))
        throw new Error('用法：bun scripts/check.ts [--build]');
    await runChecks(args.length === 1, runTask).catch((error: Error) => {
        console.error(error.message);
        process.exitCode = 1;
    });
}
