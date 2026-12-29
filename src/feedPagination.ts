import { delay } from './lib/abortableDelay';
import type { PageResult } from './types';

const FEED_BRANCH_REQUEST_INTERVAL_MS = 200;

export interface FeedBranchState {
    nextPage: number;
    exhausted: boolean;
    error?: string;
}

interface FeedBranchFailure {
    keyword: string;
    page: number;
    message: string;
}

export interface FeedRequestPacingState {
    lastRequestFinishedAt?: number;
}

interface FeedBranchResult<T> {
    keyword: string;
    page: number;
    result: PageResult<T>;
}

interface FeedBatchResult<T> {
    results: FeedBranchResult<T>[];
    failures: FeedBranchFailure[];
    hasMore: boolean;
}

export function createFeedBranches(keywords: string[]) {
    return new Map<string, FeedBranchState>(
        keywords.map((keyword) => [keyword, { nextPage: 1, exhausted: false }]),
    );
}

function errorMessage(error: unknown) {
    return (error instanceof Error ? error.message : String(error ?? '')) || '请求失败';
}

export async function fetchNextFeedBatch<T>({
    branches,
    signal,
    request,
    intervalMs = FEED_BRANCH_REQUEST_INTERVAL_MS,
    wait = delay,
    pacing = {},
    now = Date.now,
}: {
    branches: Map<string, FeedBranchState>;
    signal: AbortSignal;
    request: (keyword: string, page: number, signal: AbortSignal) => Promise<PageResult<T>>;
    intervalMs?: number;
    wait?: (milliseconds: number, signal: AbortSignal) => Promise<void>;
    pacing?: FeedRequestPacingState;
    now?: () => number;
}): Promise<FeedBatchResult<T>> {
    const results: FeedBranchResult<T>[] = [];
    const failures: FeedBranchFailure[] = [];
    let hasMore = false;

    for (const [keyword, branch] of branches) {
        const page = branch.nextPage;
        if (branch.exhausted) continue;
        if (branch.error) {
            failures.push({ keyword, page, message: branch.error });
            continue;
        }
        if (pacing.lastRequestFinishedAt !== undefined && intervalMs > 0) {
            const remainingInterval = pacing.lastRequestFinishedAt + intervalMs - now();
            if (remainingInterval > 0) await wait(remainingInterval, signal);
        }
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');

        try {
            const result = await request(keyword, page, signal);
            if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
            const lastPage = Number.isFinite(result.lastPage)
                ? Math.max(1, Math.floor(result.lastPage))
                : page;
            branch.nextPage = page + 1;
            // A moderated or filtered page may be short even when the server
            // advertises more pages. The API adapter infers the end if metadata is missing.
            branch.exhausted = page >= lastPage;
            if (!branch.exhausted) hasMore = true;
            results.push({ keyword, page, result });
        } catch (error) {
            if (signal.aborted || (error as Error)?.name === 'AbortError') throw error;
            branch.error = errorMessage(error);
            failures.push({ keyword, page, message: branch.error });
        } finally {
            if (!signal.aborted) pacing.lastRequestFinishedAt = now();
        }
    }

    return { results, failures, hasMore };
}

export function describeFeedFailures(failures: FeedBranchFailure[], allFailed = false) {
    if (!failures.length) return '';
    const details = failures
        .map(
            ({ keyword, page, message }) =>
                `${keyword ? `“${keyword}”` : '当前信息流'}第 ${page} 页：${message}`,
        )
        .join('；');
    return `${allFailed ? '所有' : '部分'}搜索条件加载失败，刷新后可重试：${details}`;
}
