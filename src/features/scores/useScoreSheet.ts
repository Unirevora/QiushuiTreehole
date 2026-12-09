import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchScoreSheet, type ScoreSheetResult } from '../../api/scores';
import type { ScoreSheet } from '../../lib/scores';

export type ScoreSheetStatus = 'idle' | 'loading' | 'ready' | 'verification' | 'error';

/**
 * 成绩按需读取：打开面板时才请求，关闭即清空，不在页面里保留任何成绩数据。
 */
export function useScoreSheet() {
    const [sheet, setSheet] = useState<ScoreSheet | null>(null);
    const [status, setStatus] = useState<ScoreSheetStatus>('idle');
    const [error, setError] = useState('');
    const active = useRef<AbortController | null>(null);

    const load = useCallback(() => {
        active.current?.abort();
        const request = new AbortController();
        active.current = request;
        setError('');
        setStatus('loading');
        void fetchScoreSheet(request.signal)
            .then((result: ScoreSheetResult) => {
                if (request.signal.aborted) return;
                if (result.status === 'verification') {
                    setSheet(null);
                    setStatus('verification');
                    return;
                }
                setSheet(result.sheet);
                setStatus('ready');
            })
            .catch((failure: unknown) => {
                if (request.signal.aborted) return;
                setSheet(null);
                setError(failure instanceof Error ? failure.message : '成绩读取失败');
                setStatus('error');
            })
            .finally(() => {
                if (active.current === request) active.current = null;
            });
    }, []);

    const reset = useCallback(() => {
        active.current?.abort();
        active.current = null;
        setSheet(null);
        setError('');
        setStatus('idle');
    }, []);

    useEffect(() => reset, [reset]);
    return { sheet, status, error, load, reset };
}
