import { useEffect, useRef, useState } from 'react';
import { fetchReportReasons, reportContent, type ReportTarget } from '../../api';
import { HoleId, TextWithHoleIds } from '../../components/HoleId';
import { SettingsDialog } from './SettingsDialog';
import { DropdownSelect } from '../../components/DropdownSelect';

export function ReportDialog({
    target,
    onClose,
    onReported,
}: {
    target: ReportTarget;
    onClose: () => void;
    onReported: () => void;
}) {
    const [reasons, setReasons] = useState<Awaited<ReturnType<typeof fetchReportReasons>>>([]);
    const [attempt, setAttempt] = useState(0);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const submitting = useRef(false);
    const [reason, setReason] = useState('');
    const [other, setOther] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        void fetchReportReasons(controller.signal)
            .then((items) => {
                if (controller.signal.aborted) return;
                setReasons(items);
                if (!items.length) setError('暂时没有可选的举报理由');
            })
            .catch((failure: unknown) => {
                if (!controller.signal.aborted)
                    setError(failure instanceof Error ? failure.message : '加载举报理由失败');
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [attempt]);

    async function submit() {
        if (submitting.current || !reasons.some((item) => String(item.id) === reason)) return;
        submitting.current = true;
        setBusy(true);
        setError('');
        try {
            await reportContent(target, Number(reason), other.trim());
            onReported();
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : '举报提交失败');
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }

    return (
        <SettingsDialog
            title={
                <>
                    举报 <HoleId pid={target.pid} />
                </>
            }
            titleId="report-title"
            closeLabel="关闭举报"
            onClose={onClose}
            dismissible={!busy}
            footer={
                <button
                    type="submit"
                    form="report-form"
                    className="primary-button"
                    disabled={!reason || busy || loading}
                >
                    {busy ? '正在提交…' : '提交举报'}
                </button>
            }
        >
            <form
                id="report-form"
                className="report-fields"
                onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                }}
            >
                {target.cid !== undefined && <p>回复编号 {target.cid}</p>}
                <fieldset className="preference-fieldset">
                    <legend>举报理由</legend>
                    <DropdownSelect
                        label="举报理由"
                        placeholder={loading ? '正在加载…' : '请选择'}
                        disabled={busy || loading || !reasons.length}
                        value={reason}
                        onChange={setReason}
                        options={reasons.map((item) => ({ value: String(item.id), label: item.contents }))}
                    />
                </fieldset>
                <label>
                    <span className="preference-label">
                        补充说明<small>（选填）</small>
                    </span>
                    <textarea
                        rows={3}
                        value={other}
                        disabled={busy}
                        onChange={(event) => setOther(event.currentTarget.value)}
                    />
                </label>
                {error && (
                    <p role="alert">
                        <TextWithHoleIds text={error} />
                    </p>
                )}
                {!loading && !reasons.length && (
                    <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                            setError('');
                            setLoading(true);
                            setAttempt((value) => value + 1);
                        }}
                    >
                        重新加载
                    </button>
                )}
            </form>
        </SettingsDialog>
    );
}
