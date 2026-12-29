import { expect, it } from 'vitest';
import { runChecks } from './check';

const checks = ['format:check', 'lint', 'typecheck', 'test'];
const builds = ['build:browser', 'build:userscript'];

it('starts all independent checks together and stops before building in check mode', async () => {
    const started: string[] = [];
    const checking = runChecks(false, async (task) => {
        started.push(task);
        return 0;
    });
    expect(started).toEqual(checks);
    await checking;
    expect(started).toEqual(checks);
});

it('reports every failing check and never builds after a failure', async () => {
    const started: string[] = [];
    const checking = runChecks(true, async (task) => {
        started.push(task);
        if (task === 'lint') throw new Error('spawn failed');
        return task === 'test' ? 1 : 0;
    });
    await expect(checking).rejects.toThrow(/lint.*spawn failed.*test/);
    expect(started).toEqual(checks);
});

it.each(builds)('never validates a stale artifact if %s fails', async (failed) => {
    const started: string[] = [];
    const checking = runChecks(true, async (task) => {
        started.push(task);
        return task === failed ? 1 : 0;
    });
    await expect(checking).rejects.toThrow(failed);
    expect(started).toEqual([...checks, ...builds]);
});

it('propagates artifact failures after running each check and build exactly once', async () => {
    const started: string[] = [];
    const checking = runChecks(true, async (task) => {
        started.push(task);
        return task === 'verify-artifact' ? 1 : 0;
    });
    await expect(checking).rejects.toThrow('verify-artifact');
    expect(started).toEqual([...checks, ...builds, 'verify-artifact']);
});
