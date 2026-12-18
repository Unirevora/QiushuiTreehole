import { AddRegular, LeafRegular, Refresh3Regular } from '../components/icons';
import type { ComponentProps, RefObject } from 'react';
import { useFeedComposerFold } from './useFeedComposerFold';
import { ICON_SIZE } from '../components/iconSizes';
import { Composer } from '../features/composer/Composer';
import type { FeedMode, PostingIdentity } from '../types';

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
    const { collapsed, frame, editor, openComposer } = useFeedComposerFold(scrollRef);

    return (
        <section className="feed-masthead" data-collapsed={collapsed || undefined}>
            <div className="feed-composer-frame" ref={frame}>
                <div className="feed-composer-content" ref={editor} id="feed-composer" inert={collapsed}>
                    <Composer {...composer} />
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
                            <strong>{leafBalance}</strong> 树叶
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
                    <button type="button" className="feed-action-button" onClick={onRefresh}>
                        <Refresh3Regular size={ICON_SIZE.action} />
                        刷新
                    </button>
                    <div className="feed-compose-slot" inert={!collapsed}>
                        <button
                            type="button"
                            className="feed-action-button feed-compose-button"
                            aria-label="发布树洞"
                            aria-controls="feed-composer"
                            onClick={openComposer}
                        >
                            <AddRegular size={ICON_SIZE.action} />
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
