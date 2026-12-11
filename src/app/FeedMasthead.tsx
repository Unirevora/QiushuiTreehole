import { AddRegular, CloseRegular, LeafRegular, Refresh3Regular } from '@mingcute/react/core-regular';
import { type ComponentProps, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ICON_SIZE } from '../components/iconSizes';
import { Composer } from '../features/composer/Composer';
import type { FeedMode, PostingIdentity } from '../types';

export const feedCompactThreshold = 48;

export function FeedMasthead({
    mode,
    identity,
    composer,
    leafBalance,
    leafStatus,
    onRefresh,
    onSelectIdentity,
    scrollRef,
}: {
    mode: FeedMode;
    identity?: PostingIdentity;
    composer: ComponentProps<typeof Composer>;
    leafBalance: number | string;
    leafStatus?: string;
    onRefresh: () => void;
    onSelectIdentity: (id: number) => void;
    scrollRef: RefObject<HTMLDivElement | null>;
}) {
    const [scrolled, setScrolled] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [editing, setEditing] = useState(false);
    const editor = useRef<HTMLDivElement>(null);
    const composerButton = useRef<HTMLButtonElement>(null);
    const focusEditor = useRef(false);
    const collapsed = scrolled && !expanded && !editing;

    useEffect(() => {
        const viewport = scrollRef.current;
        if (!viewport) return;
        const update = () => {
            const next = viewport.scrollTop > feedCompactThreshold;
            setScrolled(next);
            if (!next) setExpanded(false);
        };
        update();
        viewport.addEventListener('scroll', update, { passive: true });
        return () => viewport.removeEventListener('scroll', update);
    }, [scrollRef]);

    useLayoutEffect(() => {
        if (!collapsed && focusEditor.current) {
            focusEditor.current = false;
            editor.current?.querySelector('textarea')?.focus({ preventScroll: true });
        }
    }, [collapsed]);

    return (
        <section
            className="feed-masthead"
            data-scrolled={scrolled || undefined}
            data-collapsed={collapsed || undefined}
        >
            <div className="feed-composer-frame">
                <div
                    className="feed-composer-content"
                    ref={editor}
                    id="feed-composer"
                    inert={collapsed}
                    onFocusCapture={() => setEditing(true)}
                    onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) setEditing(false);
                    }}
                >
                    <Composer
                        {...composer}
                        onPublished={(hole) => {
                            composer.onPublished(hole);
                            if (scrolled) composerButton.current?.focus({ preventScroll: true });
                            setExpanded(false);
                        }}
                    />
                </div>
            </div>
            <div className="feed-heading">
                <div className="feed-heading-title">
                    <h1>
                        {mode === 'mine'
                            ? identity
                                ? `${identity.exclusive_id}发布的`
                                : '我的'
                            : mode === 'latest'
                              ? '最新树洞'
                              : mode === 'bounty'
                                ? '悬赏树洞'
                                : '我的关注'}
                    </h1>
                    {mode === 'bounty' && (
                        <span className="leaf-balance" role="status" title={leafStatus}>
                            <LeafRegular size={ICON_SIZE.action} aria-hidden="true" />
                            {leafBalance} 树叶
                        </span>
                    )}
                    {mode === 'mine' && composer.identities.length > 1 && (
                        <select
                            className="mine-identity-picker"
                            aria-label="切换发布昵称"
                            value={identity?.id}
                            onChange={(event) => onSelectIdentity(Number(event.currentTarget.value))}
                        >
                            {composer.identities.map((option) => (
                                <option key={option.id} value={option.id}>
                                    {option.exclusive_id}
                                </option>
                            ))}
                        </select>
                    )}
                </div>
                <div className="feed-heading-actions">
                    <button type="button" className="feed-refresh-button" onClick={onRefresh}>
                        <Refresh3Regular size={ICON_SIZE.action} />
                        刷新
                    </button>
                    <div className="feed-compose-slot" inert={!scrolled}>
                        <button
                            type="button"
                            className="feed-refresh-button feed-compose-button"
                            aria-label={collapsed ? '发布树洞' : '收起发布框'}
                            aria-expanded={!collapsed}
                            aria-controls="feed-composer"
                            ref={composerButton}
                            onClick={() => {
                                if (collapsed) focusEditor.current = true;
                                else setEditing(false);
                                setExpanded(collapsed);
                            }}
                        >
                            {collapsed ? (
                                <AddRegular size={ICON_SIZE.action} />
                            ) : (
                                <CloseRegular size={ICON_SIZE.action} />
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
