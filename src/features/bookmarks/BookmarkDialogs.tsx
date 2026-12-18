import { railSelection } from '../../components/SegmentedControl';
import {
    AddRegular,
    CheckRegular,
    CloseRegular,
    Delete2Regular,
    FolderRegular,
    Loading3Regular,
} from '../../components/icons';
import { type FormEvent, type RefObject, useRef, useState } from 'react';
import { IconButton } from '../../components/IconButton';
import type { BookmarkGroup } from '../../types';
import { ConfirmationDialog } from '../settings/ConfirmationDialog';
import { ICON_SIZE } from '../../components/iconSizes';

export function SideBookmarkMenu({
    groups,
    active,
    selectedId,
    onSelect,
    onCreate,
    onRequestDelete,
    busy,
}: {
    groups: BookmarkGroup[];
    active: boolean;
    selectedId?: number;
    onSelect: (id?: number) => void;
    onCreate: (name: string) => Promise<boolean>;
    onRequestDelete: (group: BookmarkGroup, fallbackFocus: HTMLButtonElement | null) => void;
    busy: boolean;
}) {
    const [creating, setCreating] = useState(false);
    const [name, setName] = useState('');
    const allBookmarksButton = useRef<HTMLButtonElement>(null);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const trimmed = name.trim();
        if (!trimmed || busy) return;
        if (await onCreate(trimmed)) {
            setName('');
            setCreating(false);
        }
    };

    return (
        <>
            <div className="side-heading">
                <span>收藏夹</span>
                <button
                    type="button"
                    className="side-bookmark-create"
                    aria-expanded={creating}
                    disabled={busy}
                    onClick={() => {
                        setCreating(!creating);
                        setName('');
                    }}
                >
                    <AddRegular size={ICON_SIZE.menu} />
                    新建收藏夹
                </button>
            </div>
            <div
                className="side-options side-bookmarks rail-selection"
                style={railSelection(
                    active && selectedId
                        ? groups.findIndex((group) => group.id === selectedId) + 1 + Number(creating)
                        : 0,
                )}
                role="listbox"
                aria-label="收藏夹"
            >
                <button
                    type="button"
                    ref={allBookmarksButton}
                    className={active && !selectedId ? 'active' : ''}
                    onClick={() => onSelect(undefined)}
                >
                    <span>全部收藏</span>
                    {active && !selectedId && <CheckRegular size={ICON_SIZE.menu} />}
                </button>
                {creating && (
                    <form className="side-bookmark-form" onSubmit={(event) => void submit(event)}>
                        <input
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            placeholder="收藏夹名称"
                            aria-label="收藏夹名称"
                            maxLength={24}
                            autoFocus
                        />
                        <button
                            type="button"
                            aria-label="取消新建收藏夹"
                            onClick={() => {
                                setCreating(false);
                                setName('');
                            }}
                        >
                            <CloseRegular size={ICON_SIZE.compact} />
                        </button>
                        <button type="submit" aria-label="创建收藏夹" disabled={busy || !name.trim()}>
                            {busy ? (
                                <Loading3Regular className="spin" size={ICON_SIZE.compact} />
                            ) : (
                                <CheckRegular size={ICON_SIZE.compact} />
                            )}
                        </button>
                    </form>
                )}
                {groups.map((group) => (
                    <div className="side-bookmark-row" key={group.id}>
                        <button
                            type="button"
                            className={`side-bookmark-select ${active && selectedId === group.id ? 'active' : ''}`}
                            onClick={() => onSelect(group.id)}
                        >
                            <span>
                                <FolderRegular size={ICON_SIZE.menu} />
                                {group.bookmark_name}
                            </span>
                            {typeof group.hole_count === 'number' && <small>{group.hole_count}</small>}
                        </button>
                        <IconButton
                            label={`删除收藏夹 ${group.bookmark_name}`}
                            className="side-bookmark-delete"
                            data-tooltip={undefined}
                            title="删除收藏夹"
                            disabled={busy}
                            onClick={(event) => {
                                event.stopPropagation();
                                onRequestDelete(group, allBookmarksButton.current);
                            }}
                        >
                            <Delete2Regular size={ICON_SIZE.compact} />
                        </IconButton>
                    </div>
                ))}
                {!groups.length && !creating && <span className="side-empty">还没有收藏夹</span>}
            </div>
        </>
    );
}

export function BookmarkDeleteDialog({
    target,
    busy,
    fallbackFocusRef,
    onClose,
    onConfirm,
}: {
    target: BookmarkGroup | null;
    busy: boolean;
    onClose: () => void;
    fallbackFocusRef: RefObject<HTMLButtonElement | null>;
    onConfirm: () => Promise<boolean>;
}) {
    if (!target) return null;

    return (
        <ConfirmationDialog
            title="删除收藏夹"
            confirmLabel="删除"
            busyLabel="正在删除…"
            busy={busy}
            fallbackFocusRef={fallbackFocusRef}
            onClose={onClose}
            onConfirm={onConfirm}
        >
            确定删除「{target.bookmark_name}」吗？此操作无法撤销。
        </ConfirmationDialog>
    );
}
