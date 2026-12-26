import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchBlockingWords, updateBlockingWords } from '../api';
import { readPreference, stagePreference } from '../lib/preferences';
import { createBlockingFilter } from '../lib/blockingWords';
import type { BlockingWordMode } from '../types';

export function useBlockingWords(setToast: (message: string) => void) {
    const [blockingWords, setBlockingWords] = useState<string[]>([]);
    const [blockingWordMode, setBlockingWordMode] = useState<BlockingWordMode>(() =>
        readPreference('blocking-word-mode') === 'hide' ? 'hide' : 'collapse',
    );
    const [blockingWordsBusy, setBlockingWordsBusy] = useState(false);
    const blocking = useMemo(
        () => createBlockingFilter(blockingWords, blockingWordMode),
        [blockingWords, blockingWordMode],
    );
    const saved = useRef(false);

    useEffect(() => {
        let active = true;
        void fetchBlockingWords()
            .then((words) => {
                if (active && !saved.current) setBlockingWords(words);
            })
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, []);

    const saveBlockingWords = useCallback(
        async (words: string[], nextMode: BlockingWordMode) => {
            const normalizedWords = [...new Set(words.map((word) => word.trim()).filter(Boolean))];
            const changed =
                normalizedWords.length !== blockingWords.length ||
                normalizedWords.some((word, index) => word !== blockingWords[index]);
            if (!changed && blockingWordMode === nextMode) return true;
            const undoMode =
                blockingWordMode !== nextMode ? stagePreference('blocking-word-mode', nextMode) : undefined;
            setBlockingWordsBusy(true);
            try {
                if (changed) await updateBlockingWords(normalizedWords);
            } catch (error) {
                undoMode?.();
                throw error;
            } finally {
                setBlockingWordsBusy(false);
            }
            if (changed) {
                saved.current = true;
                setBlockingWords(normalizedWords);
            }
            if (undoMode) setBlockingWordMode(nextMode);
            setToast(
                nextMode === 'hide' ? '屏蔽词已更新，将彻底隐藏匹配内容' : '屏蔽词已更新，将折叠匹配内容',
            );
            return true;
        },
        [blockingWords, blockingWordMode, setToast],
    );

    return {
        blocking,
        blockingWordsBusy,
        saveBlockingWords,
    };
}
