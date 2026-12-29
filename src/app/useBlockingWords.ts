import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchBlockingWords, updateBlockingWords } from '../api';
import { readPreference, stagePreference } from '../lib/preferences';
import {
    createBlockingFilter,
    parseFilterOptions,
    sameWords,
    storedFilterOptions,
} from '../lib/blockingWords';
import type { BlockingWordMode } from '../types';

export type BlockingStatus = 'loading' | 'ready' | 'failed';

export function useBlockingWords(setToast: (message: string) => void) {
    const [blockingWords, setBlockingWords] = useState<string[]>([]);
    const [blockingWordMode, setBlockingWordMode] = useState<BlockingWordMode>(() =>
        readPreference('blocking-word-mode') === 'hide' ? 'hide' : 'collapse',
    );
    const [local, setLocal] = useState(() => parseFilterOptions(readPreference('content-filter')));
    const [blockingStatus, setBlockingStatus] = useState<BlockingStatus>('loading');
    const [blockingWordsBusy, setBlockingWordsBusy] = useState(false);
    const [completedBounties, setCompletedBounties] = useState<ReadonlySet<number>>(() => new Set());
    const saving = useRef(false);
    const blocking = useMemo(
        () => ({
            ...createBlockingFilter(blockingWords, blockingWordMode, local, completedBounties),
            recordCompletedBounty(pid: number) {
                setCompletedBounties((current) => (current.has(pid) ? current : new Set(current).add(pid)));
            },
        }),
        [blockingWords, blockingWordMode, local, completedBounties],
    );

    const retryBlockingWords = useCallback(() => {
        setBlockingStatus((current) => (current === 'failed' ? 'loading' : current));
    }, []);

    useEffect(() => {
        if (blockingStatus !== 'loading') return;
        const controller = new AbortController();
        void fetchBlockingWords(controller.signal)
            .then((words) => {
                if (controller.signal.aborted) return;
                setBlockingWords((current) => (sameWords(current, words) ? current : [...new Set(words)]));
                setBlockingStatus('ready');
            })
            .catch(() => {
                if (!controller.signal.aborted) setBlockingStatus('failed');
            });
        return () => controller.abort();
    }, [blockingStatus]);

    const saveBlockingWords = useCallback(
        async (words: string[], nextMode: BlockingWordMode, options = local, confirmedClear = false) => {
            if (saving.current) return false;
            const normalizedWords = [...new Set(words.map((word) => word.trim()).filter(Boolean))];
            const changed = !sameWords(normalizedWords, blockingWords);
            // The endpoint replaces the entire account list. Never send a speculative or unconfirmed deletion.
            if (changed && (blockingStatus !== 'ready' || (!normalizedWords.length && !confirmedClear)))
                return false;
            const nextLocal = storedFilterOptions(options);
            const localChanged = nextLocal !== storedFilterOptions(local);
            if (!changed && blockingWordMode === nextMode && !localChanged && options.paused === local.paused)
                return true;
            const rollback: (() => void)[] = [];
            saving.current = true;
            setBlockingWordsBusy(true);
            try {
                if (blockingWordMode !== nextMode)
                    rollback.push(stagePreference('blocking-word-mode', nextMode));
                if (localChanged) rollback.push(stagePreference('content-filter', nextLocal));
                if (changed) await updateBlockingWords(normalizedWords);
            } catch (error) {
                for (const undo of rollback.reverse()) undo();
                throw error;
            } finally {
                saving.current = false;
                setBlockingWordsBusy(false);
            }
            if (changed) setBlockingWords(normalizedWords);
            setBlockingWordMode(nextMode);
            setLocal(options);
            setToast(options.paused ? '过滤已暂停，刷新页面后恢复' : '屏蔽设置已更新');
            return true;
        },
        [blockingWords, blockingWordMode, blockingStatus, local, setToast],
    );

    return {
        blocking,
        blockingStatus,
        retryBlockingWords,
        blockingWordsBusy,
        saveBlockingWords,
    };
}
