import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchComments, setBestAnswer } from '../../api';
import type { DiscussionCache } from '../../lib/discussionCache';
import { readPreference, tryWritePreference } from '../../lib/preferences';
import type { Hole, TreeholeComment } from '../../types';
import type { ThreadPreferences } from '../settings/useBrowsingPreferences';
import { mergeCommentPages } from './commentPages';

const EMPTY_COMMENTS: TreeholeComment[] = [];

export function useComments({
    hole,
    cache,
    defaultSort = 'asc',
    onBestAnswerSelected,
    onNotice,
}: {
    hole: Hole;
    cache?: DiscussionCache;
    defaultSort?: ThreadPreferences['defaultSort'];
    onBestAnswerSelected: () => void;
    onNotice: (message: string) => void;
}) {
    const [sort, selectSort] = useState<'asc' | 'desc'>(() =>
        defaultSort === 'last' ? (readPreference('comment-sort') === 'desc' ? 'desc' : 'asc') : defaultSort,
    );
    const setSort = (next: 'asc' | 'desc') => {
        selectSort(next);
        if (defaultSort === 'last' && !tryWritePreference('comment-sort', next)) {
            onNotice('无法记住评论排序，仅本次生效');
        }
    };
    const [initial] = useState(() => cache?.read(hole.pid, sort));
    const [loaded, setLoaded] = useState(initial?.items ?? EMPTY_COMMENTS);
    const [published, setPublished] = useState(EMPTY_COMMENTS);
    const revision = useRef(0);
    const comments = useMemo(() => {
        if (!published.length) return loaded;
        return sort === 'asc'
            ? mergeCommentPages(loaded, [published])
            : mergeCommentPages([...published].reverse(), [loaded]);
    }, [loaded, published, sort]);
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(initial?.lastPage ?? 1);
    const [loading, setLoading] = useState(!initial);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState('');
    const [settingBestCid, setSettingBestCid] = useState<number | null>(null);
    const requestController = useRef<AbortController | null>(null);
    const parsedRewardCost = Number(hole.reward_cost);
    const rewardCost =
        Number.isFinite(parsedRewardCost) && parsedRewardCost > 0 ? parsedRewardCost : undefined;
    const canSelectBest =
        Number(hole.kind) === 1 && Number(hole.islz) === 1 && Number(hole.has_reward_good) !== 1;

    useEffect(() => {
        const abortRequest = () => {
            requestController.current?.abort();
            requestController.current = null;
        };
        setError('');
        setPage(1);
        setPublished(EMPTY_COMMENTS);
        setLoadingMore(false);
        const remembered = cache?.read(hole.pid, sort);
        if (remembered) {
            setLoaded(remembered.items);
            setLastPage(remembered.lastPage);
            setLoading(false);
            return abortRequest;
        }
        const controller = new AbortController();
        const atStart = revision.current;
        requestController.current = controller;
        setLoading(true);
        setLoaded(EMPTY_COMMENTS);
        setLastPage(1);
        fetchComments(hole, 1, sort, controller.signal)
            .then((result) => {
                if (controller.signal.aborted) return;
                const items = mergeCommentPages([], [result.items]);
                if (revision.current === atStart) cache?.write(hole.pid, sort, { ...result, items });
                setLoaded(items);
                setLastPage(result.lastPage);
            })
            .catch((nextError: Error) => {
                if (!controller.signal.aborted && nextError.name !== 'AbortError')
                    setError(nextError.message);
            })
            .finally(() => {
                if (controller.signal.aborted) return;
                requestController.current = null;
                setLoading(false);
            });
        return abortRequest;
    }, [cache, hole.pid, sort]);

    const handleSetBest = async (comment: TreeholeComment) => {
        if (!canSelectBest || Number(comment.is_lz) !== 0 || settingBestCid !== null) return false;
        setSettingBestCid(comment.cid);
        try {
            await setBestAnswer(comment.cid);
            cache?.invalidate(hole.pid);
            setLoaded((current) =>
                current.map((item) => ({ ...item, reward_good: item.cid === comment.cid ? 1 : 0 })),
            );
            onBestAnswerSelected();
            onNotice('已指定最佳答案，悬赏树叶将发放给该洞友');
            return true;
        } catch (nextError) {
            onNotice(nextError instanceof Error ? nextError.message : '指定最佳答案失败');
            return false;
        } finally {
            setSettingBestCid(null);
        }
    };

    const loadMore = useCallback(
        async (
            find?: (items: TreeholeComment[], morePages: boolean) => TreeholeComment | null | undefined,
        ) => {
            // Two clicks in the same React batch can both see loadingMore === false.
            if (requestController.current || loading || loadingMore || page >= lastPage) return;
            const controller = new AbortController();
            requestController.current = controller;
            setLoadingMore(true);
            // A quote lookup can span many pages. Publish once, including any successful
            // pages before an error, so React never renders every intermediate prefix.
            const incoming: TreeholeComment[][] = [];
            let through = page;
            let finalPage = lastPage;
            try {
                do {
                    const { items, lastPage: availablePages } = await fetchComments(
                        hole,
                        through + 1,
                        sort,
                        controller.signal,
                    );
                    if (controller.signal.aborted) return;
                    incoming.push(items);
                    through++;
                    finalPage = availablePages;
                    const found = find?.(items, through < finalPage);
                    if (found !== undefined) return found;
                } while (find && through < finalPage);
                return null;
            } catch (nextError) {
                if (!controller.signal.aborted && (nextError as Error).name !== 'AbortError') {
                    onNotice(nextError instanceof Error ? nextError.message : '评论加载失败');
                }
            } finally {
                if (!controller.signal.aborted) {
                    requestController.current = null;
                    if (through > page) {
                        setLoaded((current) => mergeCommentPages(current, incoming));
                        setPage(through);
                        setLastPage(finalPage);
                    }
                    setLoadingMore(false);
                }
            }
        },
        [loading, loadingMore, page, lastPage, hole, sort, onNotice],
    );

    const addPublishedComment = (comment: TreeholeComment) => {
        revision.current++;
        cache?.invalidate(hole.pid);
        setPublished((current) => mergeCommentPages(current, [[comment]]));
    };

    return {
        sort,
        setSort,
        comments,
        loading,
        error,
        loadingMore,
        hasMore: page < lastPage,
        loadMore,
        rewardCost,
        canSelectBest,
        settingBestCid,
        handleSetBest,
        addPublishedComment,
    };
}
