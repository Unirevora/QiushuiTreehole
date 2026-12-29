import { memo, useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import { isDemo } from '../../api';
import type { BlockingStatus, useBlockingWords } from '../../app/useBlockingWords';
import { DropdownSelect } from '../../components/DropdownSelect';
import { IconButton } from '../../components/IconButton';
import { CloseRegular, Search2Regular } from '../../components/icons';
import { ICON_SIZE } from '../../components/iconSizes';
import { PreferenceChoices } from './PreferenceChoices';
import { ToggleSwitch } from '../../components/ToggleSwitch';
import {
    appendBlockingWords,
    createBlockingFilter,
    defaultFilterOptions,
    sameWords,
    storedFilterOptions,
    type BlockingFilter,
} from '../../lib/blockingWords';
import { normalizeSearchText } from '../../search';
import type { Hole, Tag, TagNode } from '../../types';
import { ConfirmationDialog } from './ConfirmationDialog';
import { PreferenceNavigation } from './preferencePages';
import { SettingsDialog } from './SettingsDialog';

function tagLeaves(tags: TagNode[]): Tag[] {
    return tags.flatMap((tag) =>
        tag.children?.length
            ? tagLeaves(tag.children)
            : [{ id: tag.id, tag_name: tag.tag_name || tag.name || `标签 ${tag.id}` }],
    );
}

function FilterChip({
    text,
    action,
    busy,
    onRemove,
}: {
    text: string;
    action: string;
    busy: boolean;
    onRemove: () => void;
}) {
    return (
        <li>
            <span>{text}</span>
            <IconButton label={`${action} ${text}`} disabled={busy} onClick={onRemove}>
                <CloseRegular size={ICON_SIZE.compact} />
            </IconButton>
        </li>
    );
}

const WordList = memo(function WordList({
    words,
    busy,
    search,
    onRemove,
}: {
    words: string[];
    busy: boolean;
    search: string;
    onRemove: (word: string) => void;
}) {
    const keys = useMemo(() => words.map(normalizeSearchText), [words]);
    const term = normalizeSearchText(search).trim();
    const list = term ? words.filter((_, index) => keys[index].includes(term)) : words;
    if (!list.length) return <p className="preference-help">没有匹配的屏蔽词</p>;
    return (
        <ul className="blocking-word-list" aria-label="屏蔽词列表">
            {list.map((word) => (
                <FilterChip
                    key={word}
                    text={word}
                    action="删除屏蔽词"
                    busy={busy}
                    onRemove={() => onRemove(word)}
                />
            ))}
        </ul>
    );
});

function HiddenTags({
    tags,
    selected,
    onChange,
    busy,
}: {
    tags: TagNode[];
    selected: Tag[];
    onChange: (tags: Tag[]) => void;
    busy: boolean;
}) {
    const options = useMemo(() => {
        const hidden = new Set(selected.map(({ id }) => id));
        return tagLeaves(tags)
            .filter(({ id }) => !hidden.has(id))
            .map(({ id, tag_name }) => ({ value: id, label: tag_name }));
    }, [tags, selected]);
    return (
        <div className="blocking-tags">
            <div className="preference-choice">
                <span>隐藏标签</span>
                <DropdownSelect
                    label="按标签隐藏"
                    placeholder={options.length ? '选择标签' : '暂无可选标签'}
                    value=""
                    options={options}
                    disabled={busy || !options.length}
                    onChange={(id) => {
                        const tag = options.find((option) => option.value === id);
                        if (tag) onChange([...selected, { id, tag_name: tag.label }]);
                    }}
                />
            </div>
            {selected.length > 0 && (
                <ul className="blocking-word-list" aria-label="已隐藏的标签">
                    {selected.map((tag) => (
                        <FilterChip
                            key={tag.id}
                            text={tag.tag_name}
                            action="取消隐藏标签"
                            busy={busy}
                            onRemove={() => onChange(selected.filter(({ id }) => id !== tag.id))}
                        />
                    ))}
                </ul>
            )}
        </div>
    );
}

export function BlockingWordsDialog({
    blocking,
    holes,
    tags,
    status,
    onRetry,
    busy,
    onClose,
    onSave,
}: {
    blocking: BlockingFilter;
    holes: Hole[];
    tags: TagNode[];
    status: BlockingStatus;
    onRetry: () => void;
    busy: boolean;
    onClose: () => void;
    onSave: ReturnType<typeof useBlockingWords>['saveBlockingWords'];
}) {
    // A late first read can fill the unedited word list without discarding local changes.
    const [edited, setEdited] = useState<string[]>();
    const words = edited ?? blocking.words;
    const [mode, setMode] = useState(blocking.mode);
    const [local, setLocal] = useState(blocking.local);
    const [input, setInput] = useState('');
    const [search, setSearch] = useState<string | null>(null);
    const [feedback, setFeedback] = useState('');
    const [confirming, setConfirming] = useState(false);
    const [cleared, setCleared] = useState(false);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    const batch = useMemo(() => appendBlockingWords(words, input), [words, input]);
    const previewWords = useDeferredValue(batch.words);
    const matches = useMemo(() => {
        const filter = createBlockingFilter(
            previewWords,
            mode,
            { ...local, paused: false },
            blocking.completedBounties,
        );
        let count = 0;
        for (const hole of holes) if (filter.hides(hole) || filter.match(hole)) count++;
        return count;
    }, [holes, previewWords, mode, local, blocking.completedBounties]);
    const changedWords = !sameWords(blocking.words, batch.words);
    const dirty =
        changedWords ||
        mode !== blocking.mode ||
        local.paused !== blocking.local.paused ||
        storedFilterOptions(local) !== storedFilterOptions(blocking.local);
    const explicit = changedWords && cleared;

    const reset = () => {
        setLocal(defaultFilterOptions);
        setMode('collapse');
        setEdited(undefined);
        setInput('');
        setSearch(null);
        setCleared(false);
        setFeedback('已恢复本机默认设置，保留原词表。');
    };

    const add = () => {
        if (!batch.added || busy) return;
        setEdited(batch.words);
        setFeedback(
            `已添加 ${batch.added} 个${batch.duplicates ? `，忽略 ${batch.duplicates} 个重复词` : ''}`,
        );
        setInput('');
        inputRef.current?.focus();
    };

    const remove = useCallback(
        (word: string) => {
            if (words.length === 1 && blocking.words.length && !cleared) return setConfirming(true);
            if (words.length === 1) setSearch(null);
            setEdited(words.filter((item) => item !== word));
            setFeedback('');
        },
        [words, blocking.words.length, cleared],
    );

    return (
        <>
            <SettingsDialog
                title="屏蔽词"
                titleId="blocking-words-title"
                closeLabel="关闭屏蔽词"
                onClose={onClose}
                saveActions={{
                    onReset: reset,
                    failureMessage: '未能保存屏蔽词设置，请检查网络和浏览器存储后重试。',
                    onSave: () => onSave(batch.words, mode, local, cleared),
                    busy,
                    dirty,
                    requireExplicitSave: explicit,
                }}
            >
                <div className="preference-stack blocking-settings">
                    <section className="preference-section" aria-labelledby="blocking-list-title">
                        <div className="blocking-heading">
                            <h3 className="preference-label" id="blocking-list-title">
                                词表{status === 'ready' && <small>{words.length} 个</small>}
                            </h3>
                            {words.length > 0 && (
                                <>
                                    <button
                                        type="button"
                                        className="blocking-find"
                                        disabled={busy}
                                        aria-pressed={search !== null}
                                        onClick={() => setSearch(search === null ? '' : null)}
                                    >
                                        <Search2Regular size={ICON_SIZE.compact} />
                                        {search === null ? '查找' : '返回添加'}
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="清空词表"
                                        className="blocking-clear"
                                        disabled={busy}
                                        onClick={() => setConfirming(true)}
                                    >
                                        清空
                                    </button>
                                </>
                            )}
                        </div>
                        {status === 'loading' ? (
                            <p className="preference-help" role="status">
                                正在读取屏蔽词…
                            </p>
                        ) : status === 'failed' ? (
                            <div className="blocking-word-form">
                                <p role="alert" className="preference-help preference-error">
                                    词表读取失败，仍可修改本机规则。
                                </p>
                                <button
                                    className="secondary-button"
                                    type="button"
                                    onClick={onRetry}
                                    disabled={busy}
                                >
                                    重试
                                </button>
                            </div>
                        ) : (
                            <>
                                {search !== null ? (
                                    <input
                                        type="search"
                                        autoFocus
                                        aria-label="搜索屏蔽词"
                                        className="preference-input"
                                        value={search}
                                        placeholder="搜索词表"
                                        disabled={busy}
                                        onChange={(event) => setSearch(event.target.value)}
                                        onKeyDown={(event) => {
                                            if (event.key !== 'Escape') return;
                                            event.preventDefault();
                                            setSearch(null);
                                        }}
                                    />
                                ) : (
                                    <div className="blocking-word-form">
                                        <textarea
                                            ref={inputRef}
                                            className="preference-input"
                                            rows={1}
                                            value={input}
                                            onChange={(event) => {
                                                setInput(event.target.value);
                                                setFeedback('');
                                            }}
                                            onKeyDown={(event) => {
                                                if (
                                                    (event.ctrlKey || event.metaKey) &&
                                                    event.key === 'Enter' &&
                                                    !event.nativeEvent.isComposing
                                                ) {
                                                    event.preventDefault();
                                                    add();
                                                }
                                            }}
                                            placeholder="用换行、逗号或竖线分隔"
                                            aria-label="新的屏蔽词"
                                            disabled={busy}
                                        />
                                        <button
                                            type="button"
                                            className="blocking-add"
                                            disabled={busy || !batch.added}
                                            onClick={add}
                                        >
                                            添加
                                        </button>
                                    </div>
                                )}
                                {search === null && (feedback || batch.duplicates > 0) && (
                                    <p role="status" className="preference-help">
                                        {batch.duplicates ? `已忽略 ${batch.duplicates} 个重复词` : feedback}
                                    </p>
                                )}
                                {words.length > 0 && (
                                    <WordList
                                        words={words}
                                        busy={busy}
                                        search={search ?? ''}
                                        onRemove={remove}
                                    />
                                )}
                                <p className="preference-help">
                                    {isDemo ? '演示词表仅保存在本机。' : '词表与树洞账号同步。'}
                                </p>
                                {explicit && (
                                    <p className="preference-help preference-error" role="status">
                                        已在草稿中清空原词表。请点「保存」确认，或点「取消」放弃。
                                    </p>
                                )}
                            </>
                        )}
                    </section>
                    <fieldset className="preference-fieldset blocking-rules" disabled={busy}>
                        <legend>本机规则</legend>
                        <PreferenceChoices
                            compact
                            label="命中屏蔽词"
                            value={mode}
                            options={[
                                ['collapse', '折叠显示'],
                                ['hide', '彻底隐藏'],
                            ]}
                            onChange={setMode}
                            disabled={busy}
                        />
                        <HiddenTags
                            tags={tags}
                            busy={busy}
                            selected={local.hiddenTags}
                            onChange={(hiddenTags) => setLocal({ ...local, hiddenTags })}
                        />
                        <div className="preference-switch-list">
                            <ToggleSwitch
                                checked={local.hideImageOnly}
                                onChange={(hideImageOnly) => setLocal({ ...local, hideImageOnly })}
                            >
                                隐藏纯图片
                            </ToggleSwitch>
                            <ToggleSwitch
                                checked={local.hideCompletedBounties}
                                onChange={(hideCompletedBounties) =>
                                    setLocal({ ...local, hideCompletedBounties })
                                }
                            >
                                隐藏已完成悬赏
                            </ToggleSwitch>
                            <ToggleSwitch
                                checked={local.paused}
                                onChange={(paused) => setLocal({ ...local, paused })}
                            >
                                <span>
                                    临时停用过滤
                                    <small aria-live="polite">
                                        已加载 {holes.length} 条，当前规则命中 {matches} 条
                                        {local.paused && ' · 刷新后恢复'}
                                    </small>
                                </span>
                            </ToggleSwitch>
                        </div>
                    </fieldset>
                </div>
            </SettingsDialog>
            {confirming && (
                <PreferenceNavigation value={null}>
                    <ConfirmationDialog
                        title="清空屏蔽词？"
                        confirmLabel="确认清空"
                        busyLabel="处理中…"
                        busy={false}
                        fallbackFocusRef={inputRef}
                        onClose={() => setConfirming(false)}
                        onConfirm={async () => {
                            setEdited([]);
                            setSearch(null);
                            setInput('');
                            setFeedback('');
                            setCleared(true);
                        }}
                    >
                        将清空全部 {words.length} 个屏蔽词及输入框中的内容。返回后点击「保存」才会生效。
                    </ConfirmationDialog>
                </PreferenceNavigation>
            )}
        </>
    );
}
