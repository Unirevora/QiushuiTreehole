import { postMenuRef } from '../../components/dropdownPlacement';
import { AddRegular, CheckRegular } from '../../components/icons';
import type { FormEvent } from 'react';
import { useState } from 'react';
import type { BookmarkGroup, Hole } from '../../types';
import { ICON_SIZE } from '../../components/iconSizes';

export function BookmarkMenu({
    hole,
    groups,
    busy,
    groupBusy,
    onSelect,
    onCreate,
}: {
    hole: Hole;
    groups: BookmarkGroup[];
    busy: boolean;
    groupBusy: boolean;
    onSelect: (group: BookmarkGroup) => void;
    onCreate: (name: string) => void;
}) {
    const [creating, setCreating] = useState(false);
    const [name, setName] = useState('');
    const currentId = hole.bookmark?.bookmark?.id ?? hole.attention_info?.bookmark_id;

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const trimmed = name.trim();
        if (groupBusy || !trimmed) return;
        onCreate(trimmed);
        setName('');
        setCreating(false);
    };

    return (
        <div
            ref={postMenuRef}
            className="popover bookmark-popover dropdown-panel"
            role="menu"
            onClick={(event) => event.stopPropagation()}
        >
            <div className="popover-title">保存到</div>
            <div className="bookmark-options dropdown-options">
                {groups.map((group) => (
                    <button
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={currentId === group.id}
                        key={group.id}
                        disabled={busy}
                        onClick={() => onSelect(group)}
                    >
                        <span>{group.bookmark_name}</span>
                        {currentId === group.id && <CheckRegular size={ICON_SIZE.menu} />}
                    </button>
                ))}
            </div>
            {creating ? (
                <form className="new-bookmark-form" onSubmit={submit}>
                    <input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        aria-label="收藏夹名称"
                        placeholder="收藏夹名称"
                        maxLength={24}
                        autoFocus
                    />
                    <button type="submit" className="small-primary" disabled={groupBusy || !name.trim()}>
                        创建
                    </button>
                </form>
            ) : (
                <button
                    type="button"
                    className="create-bookmark"
                    disabled={groupBusy}
                    onClick={() => setCreating(true)}
                >
                    <AddRegular size={ICON_SIZE.action} />
                    新建收藏夹
                </button>
            )}
        </div>
    );
}
