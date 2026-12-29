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
import { QuoteHeader, QuoteText } from '../feed/QuoteContent';
import { BlockedContentBanner } from '../feed/BlockedContentBanner';
import type { BlockingFilter } from '../../lib/blockingWords';
import type { Hole, NotificationMessage, NotificationType } from '../../types';
import { InlineError } from '../../components/InlineError';
import { SegmentedControl } from '../../components/SegmentedControl';
import { RichText } from '../../components/RichText';
import { WindowCloseButton } from '../../components/WindowCloseButton';
import { formatTime, fullTime, messageTimestamp, notificationHole } from '../../lib/presentation';
import { useOverlayLayer } from '../../lib/useOverlayLayer';
import { useSheetHeight } from '../../lib/useSheetHeight';
import { EmptyState, LoadingRows } from '../feed/FeedStates';
import { ICON_SIZE } from '../../components/iconSizes';

function NotificationQuote({
    hole,
    pid,
    blocking,
    onCopyPid,
    onOpen,
}: {
    hole?: Partial<Hole>;
    pid: number;
    blocking: BlockingFilter;
    onCopyPid: (pid: number) => void;
    onOpen: (pid: number) => void;
}) {
    const [revealed, setRevealed] = useState<string>();
    if (blocking.hides(hole ?? { pid })) return null;
    const word = hole && blocking.match(hole);
    return (
        <div className={`quoted-hole ${Number(hole?.kind) === 1 ? 'is-bounty' : ''}`}>
            <QuoteHeader pid={pid} hole={hole} onCopyPid={onCopyPid} />
            {word && revealed !== word ? (
                <BlockedContentBanner word={word} quoted onReveal={() => setRevealed(word)} />
            ) : (
                hole?.text && <QuoteText text={hole.text} onPid={onOpen} />
            )}
        </div>
    );
}

export function NotificationCenter({
    open,
    blocking,
    onClose,
    onOpenHole,
    onCopyPid,
    onReadChanged,
}: {
    open: boolean;
    blocking: BlockingFilter;
    onClose: () => void;
    onCopyPid: (pid: number) => void;
    onOpenHole: (pid: number) => void;
    onReadChanged: () => void;
}) {
    const [tab, setTab] = useState<NotificationType>('int_msg');
    const [messages, setMessages] = useState<NotificationMessage[]>([]);
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [marking, setMarking] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [readError, setReadError] = useState('');
    const error = loadError || readError;
    const activeRequest = useRef<AbortController | null>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const layerRef = useRef<HTMLDivElement>(null);
    const dialogRef = useRef<HTMLElement>(null);
    useSheetHeight(dialogRef, open, `${error}:${messages.length}`, loading);
    const tabRefs = useRef<Record<NotificationType, HTMLButtonElement | null>>({
        int_msg: null,
        sys_msg: null,
    });

    const markRead = useCallback(
        async (signal: AbortSignal, categories: NotificationType[]) => {
            setMarking(true);
            const results = await Promise.allSettled(categories.map((type) => markNotificationsRead(type)));
            const failed = categories.filter((_, index) => results[index].status === 'rejected');
            // Receipts still affect the global badge after the originating list has closed.
            if (failed.length < categories.length) onReadChanged();
            if (signal.aborted) return;
            setMarking(false);
            if (categories.includes(tab) && !failed.includes(tab)) {
                setMessages((current) =>
                    current.map((message) => (message.is_read ? message : { ...message, is_read: 1 })),
                );
            }
            const names = failed.map((type) => (type === 'sys_msg' ? '系统通知' : '互动消息'));
            setReadError(names.length ? `${names.join('和')}标记已读失败` : '');
        },
        [onReadChanged, tab],
    );

    const loadMessages = useCallback(
        async (nextPage = 1, previous: NotificationMessage[] = []) => {
            activeRequest.current?.abort();
            const controller = new AbortController();
            const { signal } = controller;
            activeRequest.current = controller;
            setMarking(false);
            if (nextPage > 1) setLoadingMore(true);
            else {
                setLoading(true);
                setMessages([]);
                setPage(1);
                setLastPage(1);
            }
            setLoadError('');
            setReadError('');
            try {
                const result = await fetchNotifications(tab, nextPage, undefined, signal);
                if (signal.aborted) return;
                // New arrivals can shift page boundaries. Preserve already displayed read receipts.
                const seen = new Set(previous.map((message) => message.id));
                const fresh = result.items.filter(({ id }) => {
                    if (seen.has(id)) return false;
                    seen.add(id);
                    return true;
                });
                setMessages(previous.length ? [...previous, ...fresh] : fresh);
                setPage(nextPage);
                setLastPage(result.lastPage);
                if (tab === 'sys_msg' && fresh.some((message) => !message.is_read)) {
                    void markRead(signal, ['sys_msg']);
                }
            } catch (nextError) {
                if (!signal.aborted) {
                    setLoadError(nextError instanceof Error ? nextError.message : '消息加载失败');
                }
            } finally {
                if (!signal.aborted) {
                    setLoading(false);
                    setLoadingMore(false);
                }
            }
        },
        [markRead, tab],
    );

    useEffect(() => {
        if (open) void loadMessages();
        else setLoading(true);
        return () => {
            activeRequest.current?.abort();
            activeRequest.current = null;
        };
    }, [loadMessages, open]);

    useOverlayLayer(layerRef, { open, onClose, bodyClass: 'notification-layer-open' });

    useLayoutEffect(() => {
        if (open) closeRef.current?.focus({ preventScroll: true });
    }, [open]);

    if (!open) return null;

    const switchTab = (next: NotificationType) => {
        if (next === tab) return;
        // Never render the previous list using the new tab's message format.
        setLoading(true);
        setMessages([]);
        setTab(next);
        tabRefs.current[next]?.focus();
    };

    const cycleTab = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        switchTab(tab === 'int_msg' ? 'sys_msg' : 'int_msg');
    };

    const markAll = () => {
        const request = activeRequest.current;
        if (request) void markRead(request.signal, ['int_msg', 'sys_msg']);
    };

    const openMessage = (
        message: NotificationMessage,
        pid = notificationHole(message)?.pid ?? message.pid,
    ) => {
        if (!pid) return;
        if (tab === 'int_msg' && !message.is_read) {
            // The receipt must never delay navigation or reopen a post the user has closed.
            void markNotificationRead(message.id).then(onReadChanged, () => undefined);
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
                    <div className="sheet-header-actions">
                        <button
                            type="button"
                            className="sheet-action-button"
                            disabled={loading || loadingMore || marking}
                            onClick={markAll}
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
                                onClick={() => switchTab('int_msg')}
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
                                onClick={() => switchTab('sys_msg')}
                                onKeyDown={cycleTab}
                                ref={(node) => {
                                    tabRefs.current.sys_msg = node;
                                }}
                            >
                                系统通知
                            </button>
                        </SegmentedControl>
                    </div>
                    <WindowCloseButton ref={closeRef} label="关闭消息" onClick={onClose} />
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
                        <LoadingRows count={1} />
                    ) : error && !messages.length ? (
                        <InlineError message={error} />
                    ) : messages.length ? (
                        <>
                            {error && <InlineError message={error} />}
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
                                        onClick={() => openMessage(message)}
                                        onKeyDown={(event) => {
                                            if (
                                                !pid ||
                                                event.target !== event.currentTarget ||
                                                (event.key !== 'Enter' && event.key !== ' ')
                                            )
                                                return;
                                            event.preventDefault();
                                            openMessage(message);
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
                                            <NotificationQuote
                                                pid={pid}
                                                hole={hole}
                                                blocking={blocking}
                                                onCopyPid={onCopyPid}
                                                onOpen={(target) => openMessage(message, target)}
                                            />
                                        )}
                                    </article>
                                );
                            })}
                            {page < lastPage && (
                                <button
                                    type="button"
                                    className="load-more"
                                    disabled={loadingMore || marking}
                                    onClick={() => void loadMessages(page + 1, messages)}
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
