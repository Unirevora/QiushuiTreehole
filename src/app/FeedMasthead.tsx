import { DropdownSelect } from '../components/DropdownSelect';
import { AddRegular, CloseRegular, LeafRegular, Refresh3Regular } from '../components/icons';
import { memo, useContext, useLayoutEffect, type ComponentProps, type RefObject } from 'react';
import { MobileLayout } from '../lib/useMediaQuery';
import { useOverlayLayer } from '../lib/useOverlayLayer';
import { WindowCloseButton } from '../components/WindowCloseButton';
import { useFeedComposerFold } from './useFeedComposerFold';
import { ICON_SIZE } from '../components/iconSizes';
import { Composer } from '../features/composer/Composer';
import type { FeedMode, PostingIdentity } from '../types';

export const FeedMasthead = memo(function FeedMasthead({
    mode,
    showComposer,
    composing,
    onCloseComposer,
    identity,
    tags,
    identities,
    onPublished,
    onNotice,
    leafBalance,
    leafStatus,
    onRefresh,
    onSelectIdentity,
    scrollRef,
}: ComponentProps<typeof Composer> & {
    mode: FeedMode;
    showComposer: boolean;
    composing: boolean;
    onCloseComposer: () => void;
    identity?: PostingIdentity;
    leafBalance: number | string;
    leafStatus?: string;
    onRefresh: () => void;
    onSelectIdentity: (id: number) => void;
    scrollRef: RefObject<HTMLDivElement | null>;
}) {
    const { collapsed, frame, editor, openComposer, closeComposer } = useFeedComposerFold(
        scrollRef,
        showComposer,
    );
    const mobile = useContext(MobileLayout);
    useOverlayLayer(editor, { open: composing, onClose: onCloseComposer, bodyClass: 'drawer-open' });
    useLayoutEffect(() => {
        if (composing) editor.current?.querySelector('textarea')?.focus({ preventScroll: true });
    }, [composing, editor]);
    const headings: Record<FeedMode, string> = {
        mine: identity ? `${identity.exclusive_id}发布的` : '我的',
        latest: '最新树洞',
        bounty: '悬赏树洞',
        bookmarks: '我的关注',
    };

    return (
        <section
            className="feed-masthead"
            data-collapsed={(!mobile && collapsed) || undefined}
            data-composing={composing || undefined}
        >
            <div className="feed-composer-frame" ref={frame}>
                {/* Keep the same editor mounted across dismissals and rotation, including unsent files. */}
                <div
                    className={mobile ? 'composer-layer drawer-layer' : 'feed-composer-content'}
                    ref={editor}
                    id="feed-composer"
                    inert={mobile ? !composing : collapsed}
                    hidden={mobile && !composing}
                    role={mobile ? 'dialog' : undefined}
                    aria-modal={composing || undefined}
                    aria-labelledby={mobile ? 'compose-title' : undefined}
                >
                    {mobile && (
                        <button
                            type="button"
                            className="drawer-scrim"
                            tabIndex={-1}
                            aria-hidden="true"
                            onClick={onCloseComposer}
                        />
                    )}
                    <div className="composer-sheet">
                        {mobile && (
                            <header>
                                <h2 id="compose-title">发布树洞</h2>
                                <WindowCloseButton label="收起发帖框" onClick={onCloseComposer} />
                            </header>
                        )}
                        <Composer
                            tags={tags}
                            identities={identities}
                            onNotice={onNotice}
                            onPublished={(hole) => {
                                if (mobile) onCloseComposer();
                                else if (!showComposer) closeComposer();
                                onPublished(hole);
                            }}
                        />
                    </div>
                </div>
            </div>
            <div className="feed-heading">
                <div className="feed-heading-title">
                    {mode === 'mine' && identities.length > 1 ? (
                        <DropdownSelect
                            headingId="mine-identity-title"
                            headingLevel="h1"
                            label="切换发布昵称"
                            triggerText={headings[mode]}
                            value={identity?.id ?? ''}
                            options={identities.map((item) => ({
                                value: item.id,
                                label: item.exclusive_id,
                            }))}
                            onChange={onSelectIdentity}
                        />
                    ) : (
                        <h1>{headings[mode]}</h1>
                    )}
                    {mode === 'bounty' && (
                        <span className="leaf-balance" role="status" title={leafStatus}>
                            <LeafRegular size={ICON_SIZE.action} aria-hidden="true" />
                            <strong>{leafBalance}</strong> 树叶
                        </span>
                    )}
                </div>
                <div className="feed-heading-actions">
                    <button
                        type="button"
                        className="feed-action-button"
                        aria-label="刷新"
                        onClick={onRefresh}
                    >
                        <Refresh3Regular size={ICON_SIZE.action} />
                        <span>刷新</span>
                    </button>
                    {!mobile && (
                        <div className="feed-compose-slot" inert={!collapsed && showComposer}>
                            <button
                                type="button"
                                className="feed-action-button feed-compose-button"
                                aria-label={collapsed ? '发布树洞' : '收起发帖框'}
                                aria-expanded={!collapsed}
                                aria-controls="feed-composer"
                                onClick={collapsed ? openComposer : closeComposer}
                            >
                                {collapsed ? (
                                    <AddRegular size={ICON_SIZE.action} />
                                ) : (
                                    <CloseRegular size={ICON_SIZE.action} />
                                )}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
});
