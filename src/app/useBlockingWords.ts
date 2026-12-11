import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchBlockingWords, updateBlockingWords } from '../api';
import { readPreference, writePreference } from '../lib/preferences';
import { createBlockingFilter } from '../lib/blockingWords';
import type { BlockingWordMode } from '../types';

export function useBlockingWords(setToast: (message: string) => void) {
    const [blockingWords, setBlockingWords] = useState<string[]>([]);
    const [blockingWordMode, setBlockingWordMode] = useState<BlockingWordMode>(() =>
        readPreference('blocking-word-mode') === 'hide' ? 'hide' : 'collapse',
    );
    const [blockingWordsOpen, setBlockingWordsOpen] = useState(false);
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

    useEffect(() => {
        writePreference('blocking-word-mode', blockingWordMode);
    }, [blockingWordMode]);

    const saveBlockingWords = async (words: string[], nextMode: BlockingWordMode) => {
        setBlockingWordsBusy(true);
        try {
            const normalizedWords = [...new Set(words.map((word) => word.trim()).filter(Boolean))];
            await updateBlockingWords(normalizedWords);
            saved.current = true;
            setBlockingWords(normalizedWords);
            setBlockingWordMode(nextMode);
            setBlockingWordsOpen(false);
            setToast(
                nextMode === 'hide' ? '屏蔽词已更新，将彻底隐藏匹配内容' : '屏蔽词已更新，将折叠匹配内容',
            );
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '屏蔽词更新失败');
        } finally {
            setBlockingWordsBusy(false);
        }
    };

    return {
        blocking,
        blockingWordsOpen,
        setBlockingWordsOpen,
        blockingWordsBusy,
        saveBlockingWords,
    };
}
