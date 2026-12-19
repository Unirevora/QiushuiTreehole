import { useState } from 'react';
import type { FeedMode } from '../../types';

export function LoadingRows({ count = 3 }: { count?: number }) {
    return (
        <div className="skeleton-list" aria-label="正在加载">
            {Array.from({ length: count }, (_, item) => (
                <div className="skeleton-row" key={item}>
                    <span className="skeleton-line short" />
                    <span className="skeleton-line" />
                    <span className="skeleton-line medium" />
                </div>
            ))}
        </div>
    );
}

type EmptyMessage = { title: string; subtitle: string };

export function EmptyState({ message }: { message: EmptyMessage | null }) {
    const [lastMessage, setLastMessage] = useState(message);
    if (message && (message.title !== lastMessage?.title || message.subtitle !== lastMessage?.subtitle)) {
        setLastMessage(message);
    }
    const content = message ?? lastMessage;

    return (
        <div className="empty-state" inert={!message}>
            <div className="empty-state-frame">
                <div className="empty-state-copy" role="status">
                    <strong>{content?.title}</strong>
                    <span lang="en">{content?.subtitle}</span>
                </div>
            </div>
        </div>
    );
}

const feedEmptyText = {
    latest: { title: '此间尚静', subtitle: 'No posts yet' },
    bookmarks: { title: '未有所藏', subtitle: 'No bookmarks' },
    bounty: { title: '悬赏未至', subtitle: 'No bounties' },
    mine: { title: '尚未落笔', subtitle: 'No posts from this identity' },
} satisfies Record<FeedMode, EmptyMessage>;

export function feedEmptyMessage(mode: FeedMode, searching: boolean): EmptyMessage {
    return searching ? { title: '寻而未见', subtitle: 'No matching posts' } : feedEmptyText[mode];
}
