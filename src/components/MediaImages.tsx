import { createContext, memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { fetchCommentImage, fetchHoleImage } from '../api';
import { acquireMedia } from '../lib/mediaResource';
import { useNearViewport } from '../lib/useNearViewport';
import { ImageLightbox } from './ImageLightbox';
import { PicRegular, Loading3Regular } from './icons';
import { ICON_SIZE } from './iconSizes';

export const ManualImageLoading = createContext(false);
type Variant = 'post' | 'comment';

// Leave two pairs at the end instead of a row with a single oversized tile.
function galleryRows<T>(items: T[]) {
    const rows: T[][] = [];
    for (let i = 0; i < items.length;) {
        const count = items.length - i === 4 ? 2 : 3;
        rows.push(items.slice(i, i + count));
        i += count;
    }
    return rows;
}

type Selection = { id: number; opener: HTMLImageElement };
type Picture = { id: number; alt: string };

function AlbumCover({
    slots,
    sources,
    count,
    onOpen,
}: {
    slots: Picture[];
    sources: Record<number, string>;
    count: number;
    onOpen: (selection: Selection) => void;
}) {
    const cover = useRef<HTMLImageElement>(null);
    const [first, second, third] = slots;
    if (!sources[first.id]) return null;
    return (
        <button
            type="button"
            className="media-album"
            aria-label={`查看相册，共 ${count} 张图片`}
            onClick={(event) => {
                event.stopPropagation();
                event.currentTarget.focus({ preventScroll: true });
                if (cover.current) onOpen({ id: first.id, opener: cover.current });
            }}
        >
            {third && sources[third.id] && (
                <img className="album-back" src={sources[third.id]} alt="" draggable={false} />
            )}
            {second && sources[second.id] && (
                <img className="album-middle" src={sources[second.id]} alt="" draggable={false} />
            )}
            <img
                ref={cover}
                className="album-front"
                src={sources[first.id]}
                alt={first.alt}
                draggable={false}
            />
            <span aria-hidden="true">{count} 张</span>
        </button>
    );
}

type GalleryProps = { ids: string; variant: Variant; legacy?: boolean; album?: boolean };
const Gallery = memo(function Gallery({ ids, variant, legacy = false, album = false }: GalleryProps) {
    const manual = useContext(ManualImageLoading);
    const [attempt, setAttempt] = useState(0);
    const items = useMemo(
        () =>
            [...new Set(ids.split(',').map(Number))]
                .filter((id) => Number.isSafeInteger(id) && id > 0)
                .map((id, index) => ({
                    id,
                    alt: legacy
                        ? `洞 ${id} 的配图`
                        : `${variant === 'post' ? '树洞' : '评论'}配图 ${index + 1}`,
                })),
        [ids, variant, legacy],
    );
    if (!items.length) return null;
    const request = () => setAttempt((current) => current + 1);
    if (manual && !attempt) return <LoadImages onClick={request} label={`点击加载 ${items.length} 张图片`} />;
    return (
        <ImageGrid
            key={`${attempt}:${album}`}
            items={items}
            variant={variant}
            legacy={legacy}
            album={album}
            requested={attempt > 0}
            retry={request}
        />
    );
});

function LoadImages({ label, onClick }: { label: string; onClick?: () => void }) {
    return (
        <button
            type="button"
            className="load-more load-images"
            disabled={!onClick}
            onClick={(event) => {
                event.stopPropagation();
                onClick?.();
            }}
        >
            {onClick ? (
                <PicRegular size={ICON_SIZE.action} />
            ) : (
                <Loading3Regular className="spin" size={ICON_SIZE.action} />
            )}
            {label}
        </button>
    );
}

function ImageGrid({
    items,
    variant,
    legacy,
    album,
    requested,
    retry,
}: {
    items: Picture[];
    variant: Variant;
    legacy: boolean;
    album: boolean;
    requested: boolean;
    retry: () => void;
}) {
    const anchor = useRef<HTMLDivElement>(null);
    const near = useNearViewport(anchor);
    const [sources, setSources] = useState<Record<number, string>>({});
    const [selection, setSelection] = useState<Selection>();
    const loadNow = requested || near;

    useEffect(() => {
        if (!loadNow) return;
        let active = true;
        const load = legacy ? fetchHoleImage : fetchCommentImage;
        const leases: ReturnType<typeof acquireMedia>[] = [];
        // The cover shows at most three layers. Only replace a layer when its download fails.
        let cursor = 0;
        const loadNext = () => {
            if (cursor >= items.length) return;
            const { id } = items[cursor++];
            const lease = acquireMedia(`${legacy ? 'post' : 'thumbnail'}:${id}`, (signal) =>
                load(id, signal),
            );
            leases.push(lease);
            void lease.url.then((url) => {
                if (!active) return;
                setSources((current) => ({ ...current, [id]: url }));
                if (!url) loadNext();
            });
        };
        const limit = album ? Math.min(items.length, 3) : items.length;
        while (cursor < limit) loadNext();
        return () => {
            active = false;
            leases.forEach((lease) => lease.release());
        };
    }, [items, legacy, loadNow, album]);

    const slots = items.filter((item) => sources[item.id] !== '');
    if (!slots.length) return <LoadImages label="图片加载失败，重试" onClick={retry} />;
    if (requested && !(album ? sources[slots[0].id] : slots.some((item) => sources[item.id]))) {
        return <LoadImages label="正在加载图片" />;
    }
    const thumbnail = ({ id, alt }: Picture) =>
        sources[id] ? (
            <img
                key={id}
                className={`${variant}-image`}
                src={sources[id]}
                alt={alt}
                onLoad={(event) => {
                    const img = event.currentTarget;
                    const ratio = Math.max(0.7, Math.min(1.8, img.naturalWidth / img.naturalHeight));
                    img.closest<HTMLElement>('.media-tile')?.style.setProperty('--tile-ratio', String(ratio));
                }}
                role="button"
                tabIndex={0}
                title="点击放大图片"
                onClick={(event) => {
                    event.stopPropagation();
                    event.currentTarget.focus({ preventScroll: true });
                    setSelection({ id, opener: event.currentTarget });
                }}
                onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    event.stopPropagation();
                    event.currentTarget.click();
                }}
            />
        ) : null;
    return (
        <div className={legacy ? undefined : `${variant}-media-list`} ref={anchor}>
            {album && items.length > 1 ? (
                <AlbumCover slots={slots} sources={sources} count={items.length} onOpen={setSelection} />
            ) : slots.length > 1 ? (
                galleryRows(slots).map((row) => (
                    <div className="media-row" key={row[0].id}>
                        {row.map((item) => (
                            <span className="media-tile" key={item.id}>
                                {thumbnail(item)}
                            </span>
                        ))}
                    </div>
                ))
            ) : (
                slots.map(thumbnail)
            )}
            {selection && (
                <ImageLightbox
                    images={items}
                    thumbnails={sources}
                    initial={selection}
                    legacy={legacy}
                    onClose={() => {
                        setSelection(undefined);
                    }}
                />
            )}
        </div>
    );
}

export function PostImage({ pid }: { pid: number }) {
    return <Gallery key={pid} ids={String(pid)} variant="post" legacy />;
}

export function MediaImages({
    mediaIds,
    variant,
    album,
}: {
    mediaIds?: string;
    variant: Variant;
    album?: boolean;
}) {
    return mediaIds ? <Gallery key={mediaIds} ids={mediaIds} variant={variant} album={album} /> : null;
}
