import { Loading3Regular } from '../../components/icons';
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { fetchNotifications, markNotificationRead, markNotificationsRead } from '../../api';
import { HoleId } from '../../components/HoleId';
import { InlineError } from '../../components/InlineError';
import { SegmentedControl } from '../../components/SegmentedControl';
import { RichText } from '../../components/RichText';
import { WindowCloseButton } from '../../components/WindowCloseButton';
import { formatTime, fullTime, messageTimestamp, notificationHole } from '../../lib/presentation';
import { useOverlayLayer } from '../../lib/useOverlayLayer';
import { useSheetHeight } from '../../lib/useSheetHeight';
import type { NotificationMessage, NotificationType } from '../../types';
import { EmptyState, LoadingRows } from '../feed/FeedStates';
import { ICON_SIZE } from '../../components/iconSizes';

export function NotificationCenter({
    open,
    onClose,
    onOpenHole,
    onReadChanged,
}: {
    open: boolean;
    onClose: () => void;
    onOpenHole: (pid: number) => void;
    onReadChanged: () => void;
}) {
    const [tab, setTab] = useState<NotificationType>('int_msg');
    const [messages, setMessages] = useState<NotificationMessage[]>([]);
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState('');
    const activeRequest = useRef<AbortController | null>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const layerRef = useRef<HTMLDivElement>(null);
    const dialogRef = useRef<HTMLElement>(null);
    const measureKey = `${tab}:${loading ? 1 : 0}:${error}:${messages.length}`;
    useSheetHeight(dialogRef, open, undefined, measureKey);
    const tabRefs = useRef<Record<NotificationType, HTMLButtonElement | null>>({
        int_msg: null,
        sys_msg: null,
    });

    const loadMessages = useCallback(
        async (nextPage = 1, append = false) => {
            activeRequest.current?.abort();
            const controller = new AbortController();
            const { signal } = controller;
            activeRequest.current = controller;
            if (append) setLoadingMore(true);
            else setLoading(true);
            setError('');
            try {
                const result = await fetchNotifications(tab, nextPage, undefined, signal);
                if (signal.aborted) return;
                setMessages((current) => (append ? [...current, ...result.items] : result.items));
                setPage(nextPage);
                setLastPage(result.lastPage);
                if (tab === 'sys_msg') {
                    await markNotificationsRead('sys_msg');
                    if (signal.aborted) return;
                    setMessages((current) => current.map((message) => ({ ...message, is_read: 1 })));
                    onReadChanged();
                }
            } catch (nextError) {
                if (!signal.aborted) {
                    setError(nextError instanceof Error ? nextError.message : '消息加载失败');
                }
            } finally {
                if (!signal.aborted) {
                    activeRequest.current = null;
                    setLoading(false);
                    setLoadingMore(false);
                }
            }
        },
        [onReadChanged, tab],
    );

    useEffect(() => {
        if (open) void loadMessages();
        return () => {
            activeRequest.current?.abort();
            activeRequest.current = null;
        };
    }, [loadMessages, open]);

    useLayoutEffect(() => {
        if (!open) return;
        const previous = document.activeElement;
        closeRef.current?.focus({ preventScroll: true });
        return () => {
            if (previous instanceof HTMLElement && previous.isConnected)
                previous.focus({ preventScroll: true });
        };
    }, [open]);

    useOverlayLayer(layerRef, { open, onClose, bodyClass: 'notification-layer-open' });

    if (!open) return null;

    const switchTab = (next: NotificationType) => {
        setTab(next);
        tabRefs.current[next]?.focus();
    };

    const cycleTab = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        switchTab(tab === 'int_msg' ? 'sys_msg' : 'int_msg');
    };

    const markAll = async () => {
        try {
            await Promise.all([markNotificationsRead('int_msg'), markNotificationsRead('sys_msg')]);
            setMessages((current) => current.map((message) => ({ ...message, is_read: 1 })));
            onReadChanged();
        } catch (nextError) {
            setError(nextError instanceof Error ? nextError.message : '标记已读失败');
        }
    };

    const openMessage = async (
        message: NotificationMessage,
        pid = notificationHole(message)?.pid ?? message.pid,
    ) => {
        if (!pid) return;
        if (tab === 'int_msg' && !message.is_read) {
            try {
                await markNotificationRead(message.id);
                setMessages((current) =>
                    current.map((item) => (item.id === message.id ? { ...item, is_read: 1 } : item)),
                );
                onReadChanged();
            } catch {
                // Opening the referenced post is still useful if the read receipt fails.
            }
        }
        onClose();
        onOpenHole(pid);
    };

    return (
        <div
            ref={layerRef}
            className="drawer-layer notification-layer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notification-title"
        >
            <button
                type="button"
                className="drawer-scrim"
                aria-label="关闭通知浮层"
                tabIndex={-1}
                onClick={onClose}
            />
            <section className="notification-dialog" ref={dialogRef}>
                <header>
                    <h2 id="notification-title">消息通知</h2>
                    <div className="notification-header-actions">
                        <button
                            type="button"
                            className="segmented-option mark-read-button"
                            onClick={() => void markAll()}
                        >
                            全部已读
                        </button>
                        <SegmentedControl className="segmented-equal" role="tablist" aria-label="消息类别">
                            <button
                                type="button"
                                role="tab"
                                id="notification-tab-int_msg"
                                aria-selected={tab === 'int_msg'}
                                aria-controls="notification-panel"
                                tabIndex={tab === 'int_msg' ? 0 : -1}
                                className="segmented-option"
                                onClick={() => setTab('int_msg')}
                                onKeyDown={cycleTab}
                                ref={(node) => {
                                    tabRefs.current.int_msg = node;
                                }}
                            >
                                互动
                            </button>
                            <button
                                type="button"
                                role="tab"
                                id="notification-tab-sys_msg"
                                aria-selected={tab === 'sys_msg'}
                                aria-controls="notification-panel"
                                tabIndex={tab === 'sys_msg' ? 0 : -1}
                                className="segmented-option"
                                onClick={() => setTab('sys_msg')}
                                onKeyDown={cycleTab}
                                ref={(node) => {
                                    tabRefs.current.sys_msg = node;
                                }}
                            >
                                系统通知
                            </button>
                        </SegmentedControl>
                    </div>
                    <WindowCloseButton
                        ref={closeRef}
                        className="notification-close"
                        label="关闭消息"
                        onClick={onClose}
                    />
                </header>
                <div
                    className="notification-list"
                    role="tabpanel"
                    id="notification-panel"
                    aria-labelledby={`notification-tab-${tab}`}
                    tabIndex={0}
                >
                    <EmptyState
                        message={
                            loading || error || messages.length
                                ? null
                                : { title: '信笺未至', subtitle: 'No notifications' }
                        }
                    />
                    {loading ? (
                        <LoadingRows />
                    ) : error && !messages.length ? (
                        <InlineError message={error} />
                    ) : messages.length ? (
                        <>
                            {messages.map((message) => {
                                const hole = notificationHole(message);
                                const pid = hole?.pid ?? message.pid;
                                const type = message.body?.type;
                                const title =
                                    tab === 'sys_msg'
                                        ? '系统通知'
                                        : type === 3
                                          ? '收到一条评论'
                                          : type === 4
                                            ? '收到一条点赞'
                                            : type === 5
                                              ? '收到一条回复'
                                              : '收到一条互动';
                                const timestamp = messageTimestamp(
                                    message.body?.created_at ?? message.timestamp,
                                );
                                const content = tab === 'sys_msg' ? message.content : message.body?.contents;
                                return (
                                    <article
                                        className={`notification-item ${message.is_read ? '' : 'unread'} ${pid ? 'clickable' : ''}`}
                                        role={pid ? 'button' : undefined}
                                        tabIndex={pid ? 0 : undefined}
                                        onClick={() => void openMessage(message)}
                                        onKeyDown={(event) => {
                                            if (
                                                !pid ||
                                                event.target !== event.currentTarget ||
                                                (event.key !== 'Enter' && event.key !== ' ')
                                            )
                                                return;
                                            event.preventDefault();
                                            void openMessage(message);
                                        }}
                                        key={`${tab}-${message.id}`}
                                    >
                                        <div className="notification-item-heading">
                                            <strong>{title}</strong>
                                            {timestamp > 0 && (
                                                <time title={fullTime(timestamp)}>
                                                    {formatTime(timestamp)}
                                                </time>
                                            )}
                                        </div>
                                        {content && (
                                            <p>
                                                <RichText text={content} />
                                            </p>
                                        )}
                                        {pid && (
                                            <div className="quoted-hole">
                                                <div className="quoted-hole-meta">
                                                    <span>原帖</span>
                                                    <HoleId pid={pid} />
                                                </div>
                                                {hole?.text && (
                                                    <p className="quoted-hole-text">
                                                        <RichText
                                                            text={hole.text}
                                                            onPid={(target) =>
                                                                void openMessage(message, target)
                                                            }
                                                        />
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </article>
                                );
                            })}
                            {page < lastPage && (
                                <button
                                    type="button"
                                    className="load-more"
                                    disabled={loadingMore}
                                    onClick={() => void loadMessages(page + 1, true)}
                                >
                                    {loadingMore && (
                                        <Loading3Regular className="spin" size={ICON_SIZE.menu} />
                                    )}
                                    查看更多
                                </button>
                            )}
                        </>
                    ) : null}
                </div>
            </section>
        </div>
    );
}
