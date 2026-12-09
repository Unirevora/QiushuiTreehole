import { ArrowRightUpRegular, Refresh3Regular, SchoolRegular } from '@mingcute/react/core-regular';
import { useCallback, useEffect, useRef, useState } from 'react';
import { officialScoreUrl } from '../../api/scores';
import { useSheetHeight } from '../../lib/useSheetHeight';
import { LoadingRows } from '../feed/FeedStates';
import { SettingsDialog } from '../settings/SettingsDialog';
import { ScoreSemesterSection } from './ScoreSemesterSection';
import { useScoreSheet } from './useScoreSheet';

export function ScoresDialog({ onClose }: { onClose: () => void }) {
    const { sheet, status, error, load, reset } = useScoreSheet();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [collapsedKeys, setCollapsedKeys] = useState<string[]>([]);
    const [hideScores, setHideScores] = useState(false);
    const toggleSemester = useCallback((key: string) => {
        setCollapsedKeys((keys) =>
            keys.includes(key) ? keys.filter((item) => item !== key) : [...keys, key],
        );
    }, []);
    // idle 与 loading 同样没有成绩数据，首帧即显示骨架屏，避免弹窗先空着再撑高。
    const pending = status === 'idle' || status === 'loading';
    // 内容异步到达（骨架屏 → 成绩列表），高度过渡与通知中心共用同一套实现。
    const measureKey = `${status}:${error}:${sheet?.semesters.length ?? 0}`;
    useSheetHeight(dialogRef, true, undefined, measureKey);

    useEffect(() => {
        load();
        return reset;
    }, [load, reset]);

    return (
        <SettingsDialog
            className="scores-dialog"
            dialogRef={dialogRef}
            title="成绩查询"
            titleId="scores-title"
            closeLabel="关闭成绩查询"
            onClose={onClose}
            footer={
                <>
                    <button
                        type="button"
                        className="scores-hide-toggle"
                        role="switch"
                        aria-checked={hideScores}
                        onClick={() => setHideScores((value) => !value)}
                    >
                        <span className="scores-hide-track" aria-hidden="true">
                            <span className="scores-hide-thumb" />
                        </span>
                        隐藏成绩
                    </button>
                    <a
                        className="secondary-button"
                        href={officialScoreUrl()}
                        target="_blank"
                        rel="noreferrer"
                    >
                        官方成绩页
                        <ArrowRightUpRegular size={14} />
                    </a>
                    <button
                        type="button"
                        className="secondary-button"
                        disabled={status === 'loading'}
                        onClick={load}
                    >
                        <Refresh3Regular size={14} />
                        重新读取
                    </button>
                </>
            }
        >
            {pending && <LoadingRows />}
            {status === 'error' && (
                <div className="scores-notice">
                    <p className="preference-help preference-error">{error}</p>
                    <button type="button" className="secondary-button" onClick={load}>
                        再试一次
                    </button>
                </div>
            )}
            {status === 'verification' && (
                <div className="scores-notice">
                    <SchoolRegular size={26} />
                    <strong>需要先完成短信验证</strong>
                    <p className="preference-help">
                        官方要求在成绩页完成一次短信认证。请在新标签页打开官方成绩页完成验证，再回到这里重新读取。
                    </p>
                </div>
            )}
            {status === 'ready' && sheet && sheet.semesters.length === 0 && (
                <p className="settings-empty">暂无成绩记录</p>
            )}
            {status === 'ready' &&
                sheet?.semesters.map((semester) => (
                    <ScoreSemesterSection
                        key={semester.key}
                        semester={semester}
                        collapsed={collapsedKeys.includes(semester.key)}
                        hideScores={hideScores}
                        onToggle={toggleSemester}
                    />
                ))}
            {status === 'ready' && sheet && sheet.semesters.length > 0 && (
                <p className="preference-help scores-footnote">
                    页面内容与校园门户查询界面一致，具体学业评价方法请咨询院系。
                </p>
            )}
        </SettingsDialog>
    );
}
