import { Delete2Regular } from '@mingcute/react/core-regular';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { IconButton } from '../../components/IconButton';
import { SegmentedControl } from '../../components/SegmentedControl';
import type { BlockingWordMode } from '../../types';
import { SettingsDialog } from './SettingsDialog';
import { ICON_SIZE } from '../../components/iconSizes';
import { PreferenceSaveActions } from './PreferenceSaveActions';

const modes = [
    { value: 'collapse', label: '折叠显示', help: '保留提示，可以手动查看原文。' },
    { value: 'hide', label: '彻底隐藏', help: '匹配的树洞从信息流中移除。' },
] as const;

export function BlockingWordsDialog({
    words,
    mode,
    busy,
    onClose,
    onSave,
}: {
    words: string[];
    mode: BlockingWordMode;
    busy: boolean;
    onClose: () => void;
    onSave: (words: string[], mode: BlockingWordMode) => void;
}) {
    const [draft, setDraft] = useState(words);
    const [draftMode, setDraftMode] = useState(mode);
    const [input, setInput] = useState('');

    useEffect(() => {
        setDraft(words);
        setDraftMode(mode);
    }, [mode, words]);

    const additions = input
        .split('|')
        .map((word) => word.trim())
        .filter(Boolean);
    const nextWords = [...new Set([...draft, ...additions])];
    const addWord = (event: FormEvent) => {
        event.preventDefault();
        if (!additions.length) return;
        setDraft(nextWords);
        setInput('');
    };

    return (
        <SettingsDialog
            title="屏蔽词"
            titleId="blocking-words-title"
            closeLabel="关闭屏蔽词设置"
            onClose={onClose}
            dismissible={!busy}
            footer={
                <PreferenceSaveActions
                    onClose={onClose}
                    onReset={() => onSave([], 'collapse')}
                    onSave={() => onSave(nextWords, draftMode)}
                    busy={busy}
                />
            }
        >
            <div className="preference-stack">
                <section className="preference-section" aria-labelledby="blocking-list-title">
                    <h3 className="preference-label" id="blocking-list-title">
                        词表
                    </h3>
                    <p className="preference-help">多个词用 | 分隔，点击保存后立即生效。</p>
                    <form className="blocking-word-form" onSubmit={addWord}>
                        <input
                            className="preference-input"
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                            placeholder="输入新的屏蔽词"
                            aria-label="新的屏蔽词"
                            disabled={busy}
                            data-initial-focus
                            maxLength={80}
                        />
                        <button
                            type="submit"
                            className="secondary-button"
                            disabled={busy || !additions.length}
                        >
                            添加
                        </button>
                    </form>
                    {draft.length > 0 ? (
                        <ul className="blocking-word-list">
                            {draft.map((word) => (
                                <li key={word}>
                                    <span>{word}</span>
                                    <IconButton
                                        label={`删除屏蔽词 ${word}`}
                                        disabled={busy}
                                        onClick={() =>
                                            setDraft((current) => current.filter((item) => item !== word))
                                        }
                                    >
                                        <Delete2Regular size={ICON_SIZE.action} />
                                    </IconButton>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="preference-help">还没有屏蔽词</p>
                    )}
                </section>
                <fieldset className="preference-fieldset" disabled={busy}>
                    <legend>命中后</legend>
                    <SegmentedControl className="blocking-mode-options">
                        {modes.map(({ value, label }) => (
                            <label key={value}>
                                <input
                                    className="visually-hidden"
                                    type="radio"
                                    name="blocking-word-mode"
                                    checked={draftMode === value}
                                    onChange={() => setDraftMode(value)}
                                />
                                <span className="segmented-option">{label}</span>
                            </label>
                        ))}
                    </SegmentedControl>
                    <p className="preference-help">{modes.find(({ value }) => value === draftMode)?.help}</p>
                </fieldset>
            </div>
        </SettingsDialog>
    );
}
