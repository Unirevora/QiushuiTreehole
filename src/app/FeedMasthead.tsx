import { AddRegular, LeafRegular, Refresh3Regular } from '@mingcute/react/core-regular';
import {
    type ComponentProps,
    type RefObject,
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';
import { ICON_SIZE } from '../components/iconSizes';
import { Composer } from '../features/composer/Composer';
import type { FeedMode, PostingIdentity } from '../types';

const keyboardCollapseThreshold = 48;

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
    const [collapsed, setCollapsed] = useState(false);
    const frame = useRef<HTMLDivElement>(null);
    const editor = useRef<HTMLDivElement>(null);
    const composerButton = useRef<HTMLButtonElement>(null);
    const focusEditor = useRef(false);
    const composerHeight = useRef(0);
    const collapse = useRef(0);

    const applyCollapse = useCallback((next: number) => {
        const limit = composerHeight.current;
        const value = Math.min(limit, Math.max(0, next));
        collapse.current = value;
        const node = frame.current;
        if (!node || !limit) return;
        node.style.height = `${limit - value}px`;
        node.style.setProperty('--composer-progress', String(value / limit));
        setCollapsed(value >= limit);
    }, []);

    useEffect(() => {
        const node = editor.current;
        if (!node) return;
        const measure = () => {
            const previous = composerHeight.current;
            composerHeight.current = node.offsetHeight;
            // A fully folded composer stays folded when its height changes. The first
            // measurement has nothing to compare against, so the composer starts open.
            applyCollapse(
                previous > 0 && collapse.current >= previous ? composerHeight.current : collapse.current,
            );
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        return () => observer.disconnect();
    }, [applyCollapse]);

    useEffect(() => {
        const viewport = scrollRef.current;
        if (!viewport) return;
        const editing = () => editor.current?.contains(document.activeElement) ?? false;
        // Scroll distance folds the composer away first, so one gesture reaches the posts,
        // and the leftover of a gesture that overshoots the top unfolds it again.
        const consume = (delta: number) => {
            if (delta > 0 && collapse.current < composerHeight.current && !editing()) {
                const room = composerHeight.current - collapse.current;
                applyCollapse(collapse.current + delta);
                if (delta > room) viewport.scrollTop += delta - room;
                return true;
            }
            if (delta < 0 && collapse.current > 0 && !editing()) {
                const leftover = viewport.scrollTop + delta;
                if (leftover >= 0) return false;
                viewport.scrollTop = 0;
                applyCollapse(collapse.current + leftover);
                return true;
            }
            return false;
        };
        const onWheel = (event: WheelEvent) => {
            if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
            if (consume(event.deltaY)) event.preventDefault();
        };
        let touchY = 0;
        const onTouchStart = (event: TouchEvent) => {
            touchY = event.touches[0]?.clientY ?? 0;
        };
        const onTouchMove = (event: TouchEvent) => {
            const y = event.touches[0]?.clientY ?? touchY;
            const delta = touchY - y;
            touchY = y;
            if (delta && consume(delta)) event.preventDefault();
        };
        const onScroll = () => {
            const offset = viewport.scrollTop;
            viewport.toggleAttribute('data-past-start', offset > 0);
            // The seam fade grows with the distance scrolled, so the first post
            // never pops into a fade the moment the feed starts to move.
            const edge = parseFloat(getComputedStyle(viewport).scrollPaddingBlockStart) || 1;
            viewport.style.setProperty('--feed-edge-progress', String(Math.min(1, offset / edge)));
            if (
                offset > keyboardCollapseThreshold &&
                collapse.current < composerHeight.current &&
                !editing()
            ) {
                applyCollapse(composerHeight.current);
            }
        };
        viewport.addEventListener('wheel', onWheel, { passive: false });
        viewport.addEventListener('touchstart', onTouchStart, { passive: true });
        viewport.addEventListener('touchmove', onTouchMove, { passive: false });
        viewport.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        return () => {
            viewport.removeEventListener('wheel', onWheel);
            viewport.removeEventListener('touchstart', onTouchStart);
            viewport.removeEventListener('touchmove', onTouchMove);
            viewport.removeEventListener('scroll', onScroll);
            viewport.removeAttribute('data-past-start');
            viewport.style.removeProperty('--feed-edge-progress');
        };
    }, [applyCollapse, scrollRef]);

    useLayoutEffect(() => {
        if (collapsed || !focusEditor.current) return;
        focusEditor.current = false;
        editor.current?.querySelector('textarea')?.focus({ preventScroll: true });
    }, [collapsed]);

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
                    <div className="feed-compose-slot" inert={!collapsed}>
                        <button
                            type="button"
                            className="feed-refresh-button feed-compose-button"
                            aria-label="发布树洞"
                            aria-controls="feed-composer"
                            ref={composerButton}
                            onClick={() => {
                                focusEditor.current = true;
                                applyCollapse(0);
                            }}
                        >
                            <AddRegular size={ICON_SIZE.action} />
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
