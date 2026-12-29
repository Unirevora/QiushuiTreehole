import { DropdownSelect } from '../components/DropdownSelect';
import { AddRegular, CloseRegular, LeafRegular, Refresh3Regular } from '../components/icons';
import { memo, type ComponentProps, type RefObject } from 'react';
import { useFeedComposerFold } from './useFeedComposerFold';
import { ICON_SIZE } from '../components/iconSizes';
import { Composer } from '../features/composer/Composer';
import type { FeedMode, PostingIdentity } from '../types';

export const FeedMasthead = memo(function FeedMasthead({
    mode,
    showComposer,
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
    const headings: Record<FeedMode, string> = {
        mine: identity ? `${identity.exclusive_id}发布的` : '我的',
        latest: '最新树洞',
        bounty: '悬赏树洞',
        bookmarks: '我的关注',
    };

    return (
        <section className="feed-masthead" data-collapsed={collapsed || undefined}>
            <div className="feed-composer-frame" ref={frame}>
                <div className="feed-composer-content" ref={editor} id="feed-composer" inert={collapsed}>
                    <Composer
                        tags={tags}
                        identities={identities}
                        onNotice={onNotice}
                        onPublished={(hole) => {
                            if (!showComposer) closeComposer();
                            onPublished(hole);
                        }}
                    />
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
                    <button type="button" className="feed-action-button" onClick={onRefresh}>
                        <Refresh3Regular size={ICON_SIZE.action} />
                        刷新
                    </button>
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
                </div>
            </div>
        </section>
    );
});
