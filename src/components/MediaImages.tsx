import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchCommentImage, fetchHoleImage } from '../api';
import { acquireMedia } from '../lib/mediaResource';
import { useNearViewport } from '../lib/useNearViewport';
import { ImageLightbox } from './ImageLightbox';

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

function AlbumCover({
    images,
    onOpen,
}: {
    images: { id: number; src: string; alt: string }[];
    onOpen: (selection: Selection) => void;
}) {
    const cover = useRef<HTMLImageElement>(null);
    const [first, second, third] = images;
    return (
        <button
            type="button"
            className="media-album"
            aria-label={`查看相册，共 ${images.length} 张图片`}
            onClick={(event) => {
                event.stopPropagation();
                event.currentTarget.focus({ preventScroll: true });
                if (cover.current) onOpen({ id: first.id, opener: cover.current });
            }}
        >
            {third && <img className="album-back" src={third.src} alt="" draggable={false} />}
            {second && <img className="album-middle" src={second.src} alt="" draggable={false} />}
            <img ref={cover} className="album-front" src={first.src} alt={first.alt} draggable={false} />
            <span aria-hidden="true">{images.length} 张</span>
        </button>
    );
}

type GalleryProps = { ids: string; variant: Variant; legacy?: boolean; album?: boolean };
function Gallery({ ids, variant, legacy = false, album = false }: GalleryProps) {
    const anchor = useRef<HTMLDivElement>(null);
    const near = useNearViewport(anchor);
    const [sources, setSources] = useState<Record<number, string>>({});
    const [selection, setSelection] = useState<Selection>();
    const items = useMemo(
        () =>
            ids
                .split(',')
                .map(Number)
                .filter((id) => Number.isSafeInteger(id) && id > 0)
                .map((id, index) => ({
                    id,
                    alt: legacy
                        ? `洞 ${id} 的配图`
                        : `${variant === 'post' ? '树洞' : '评论'}配图 ${index + 1}`,
                })),
        [ids, variant, legacy],
    );

    useEffect(() => {
        if (!near) return;
        let active = true;
        const load = legacy ? fetchHoleImage : fetchCommentImage;
        const leases = items.map(({ id }) => {
            const lease = acquireMedia(`${legacy ? 'post' : 'thumbnail'}:${id}`, (signal) =>
                load(id, signal),
            );
            void lease.url.then((url) => {
                if (active) setSources((current) => ({ ...current, [id]: url }));
            });
            return lease;
        });
        return () => {
            active = false;
            leases.forEach((lease) => lease.release());
        };
    }, [items, legacy, near]);

    if (!items.length) return null;
    const slots = items.filter((item) => sources[item.id] !== '');
    const images = slots
        .filter((item) => sources[item.id])
        .map((item) => ({ ...item, src: sources[item.id] }));
    const thumbnail = ({ id, alt }: (typeof items)[number]) =>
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
            {album && slots.length > 1
                ? sources[slots[0].id] && <AlbumCover images={images} onOpen={setSelection} />
                : slots.length > 1
                  ? galleryRows(slots).map((row) => (
                        <div className="media-row" key={row[0].id}>
                            {row.map((item) => (
                                <span className="media-tile" key={item.id}>
                                    {thumbnail(item)}
                                </span>
                            ))}
                        </div>
                    ))
                  : slots.map(thumbnail)}
            {selection && (
                <ImageLightbox
                    images={images}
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
