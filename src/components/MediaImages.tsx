import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchCommentImage, fetchHoleImage } from '../api';
import { acquireMedia } from '../lib/mediaResource';
import { useNearViewport } from '../lib/useNearViewport';
import { ImageLightbox } from './ImageLightbox';

type Variant = 'post' | 'comment';

function Gallery({ ids, variant, legacy = false }: { ids: string; variant: Variant; legacy?: boolean }) {
    const anchor = useRef<HTMLDivElement>(null);
    const near = useNearViewport(anchor);
    const [sources, setSources] = useState<Record<number, string>>({});
    const [selection, setSelection] = useState<{ id: number; opener: HTMLImageElement }>();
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
                if (active && url) setSources((current) => ({ ...current, [id]: url }));
            });
            return lease;
        });
        return () => {
            active = false;
            leases.forEach((lease) => lease.release());
        };
    }, [items, legacy, near]);

    if (!items.length) return null;
    const images = items
        .filter((item) => sources[item.id])
        .map((item) => ({ ...item, src: sources[item.id] }));
    return (
        <div className={legacy ? undefined : `${variant}-media-list`} ref={anchor}>
            {images.map(({ id, src, alt }) => (
                <img
                    key={id}
                    className={`${variant}-image`}
                    src={src}
                    alt={alt}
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
            ))}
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

export function MediaImages({ mediaIds, variant }: { mediaIds?: string; variant: Variant }) {
    return mediaIds ? <Gallery key={mediaIds} ids={mediaIds} variant={variant} /> : null;
}
