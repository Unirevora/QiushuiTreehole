import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { fetchCommentImage } from '../api';
import { acquireMedia } from '../lib/mediaResource';
import { prefersReducedMotion, sheetTiming } from '../lib/motion';
import { IconButton } from './IconButton';
import { FullscreenRegular, LeftRegular, RightRegular, ZoomInRegular, ZoomOutRegular } from './icons';
import { ICON_SIZE } from './iconSizes';
import { useImageZoom } from './useImageZoom';
import { WindowCloseButton } from './WindowCloseButton';

type Picture = { id: number; alt: string };

async function decodedOriginal(id: number, signal: AbortSignal) {
    const url = await fetchCommentImage(id, signal, true);
    if (!url || signal.aborted) return url;
    try {
        const full = new Image();
        full.src = url;
        await full.decode();
        return url;
    } catch {
        URL.revokeObjectURL(url);
        return '';
    }
}

// A missing thumbnail need not delay a full image. Request it only if the original fails.
function usePictureUrl(id: number, kind: 'original' | 'thumbnail' | undefined, attempt: number) {
    const [result, setResult] = useState<{ id: number; attempt: number; url: string }>();
    useEffect(() => {
        if (!kind) return;
        let active = true;
        const lease = acquireMedia(`${kind}:${id}`, (signal) =>
            kind === 'original' ? decodedOriginal(id, signal) : fetchCommentImage(id, signal),
        );
        void lease.url.then((url) => {
            if (active) setResult({ id, attempt, url });
        });
        return () => {
            active = false;
            lease.release();
        };
    }, [id, kind, attempt]);
    return kind && result?.id === id && result.attempt === attempt ? result.url : undefined;
}

function reveal(img: HTMLImageElement, opener?: HTMLImageElement) {
    if (img.dataset.ready) return;
    img.dataset.ready = 'true';
    if (prefersReducedMotion()) return;
    const from = opener?.getBoundingClientRect();
    const to = img.getBoundingClientRect();
    if (opener && from?.width && to.width) {
        const x = from.left + from.width / 2 - to.left - to.width / 2;
        const y = from.top + from.height / 2 - to.top - to.height / 2;
        // Match the thumbnail's cover crop without stretching the full image.
        const scale = Math.max(from.width / to.width, from.height / to.height);
        const insetX = Math.max(0, (to.width - from.width / scale) / 2);
        const insetY = Math.max(0, (to.height - from.height / scale) / 2);
        const radius = getComputedStyle(opener).borderRadius;
        img.animate(
            [
                {
                    translate: `${x}px ${y}px`,
                    scale: String(scale),
                    clipPath: `inset(${insetY}px ${insetX}px round ${parseFloat(radius) / scale}px)`,
                },
                {
                    translate: 'none',
                    scale: 'none',
                    clipPath: `inset(0 round ${getComputedStyle(img).borderRadius})`,
                },
            ],
            sheetTiming(img, 'resize'),
        );
    } else {
        img.animate([{ opacity: 0 }, { opacity: 1 }], sheetTiming(img, 'navigate'));
    }
}

export function ImageLightbox({
    images,
    thumbnails,
    initial,
    legacy,
    onClose,
}: {
    images: Picture[];
    thumbnails: Record<number, string>;
    initial: { id: number; opener: HTMLImageElement };
    legacy: boolean;
    onClose: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const closeButton = useRef<HTMLButtonElement>(null);
    const [index, setIndex] = useState(() => images.findIndex((item) => item.id === initial.id));
    const [attempt, setAttempt] = useState(0);
    const opening = useRef(true);
    const picture = images[index];
    const { id } = picture;
    const original = usePictureUrl(id, legacy ? undefined : 'original', attempt);
    const fallback = usePictureUrl(id, original === '' && !thumbnails[id] ? 'thumbnail' : undefined, attempt);
    const src = original || thumbnails[id] || fallback;
    const zoom = useImageZoom(dialog);

    useLayoutEffect(() => {
        const layer = dialog.current!;
        layer.showModal();
        return () => layer.close();
    }, []);

    const beginAttempt = () => {
        // The retry button disappears on reload or keyboard navigation.
        if (zoom.stage.current?.contains(document.activeElement)) {
            closeButton.current?.focus({ preventScroll: true });
        }
        setAttempt((value) => value + 1);
    };

    const navigate = (step: number) => {
        if (!images[index + step]) return;
        beginAttempt();
        opening.current = false;
        zoom.reset();
        setIndex(index + step);
    };

    return createPortal(
        <dialog
            ref={dialog}
            className="image-lightbox"
            aria-label={picture.alt}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                event.stopPropagation();
                if (event.target === event.currentTarget || event.target === zoom.stage.current) onClose();
            }}
            onKeyDown={(event) => {
                event.stopPropagation();
                if (event.ctrlKey || event.metaKey || event.altKey) return;
                switch (event.key) {
                    case 'ArrowLeft':
                        navigate(-1);
                        break;
                    case 'ArrowRight':
                        navigate(1);
                        break;
                    case '+':
                    case '=':
                        zoom.grow();
                        break;
                    case '-':
                        zoom.shrink();
                        break;
                    case '0':
                        zoom.reset();
                        break;
                    default:
                        return;
                }
                event.preventDefault();
            }}
        >
            <div ref={zoom.stage} className="image-lightbox-stage">
                {src ? (
                    <img
                        key={id}
                        ref={zoom.image}
                        src={src}
                        alt={picture.alt}
                        draggable={false}
                        className={`image-lightbox-image${zoom.scale > 1 ? ' is-zoomed' : ''}`}
                        {...zoom.imageProps}
                        onLoad={(event) => {
                            const img = event.currentTarget;
                            img.style.setProperty('--ratio', String(img.naturalWidth / img.naturalHeight));
                            reveal(img, opening.current ? initial.opener : undefined);
                        }}
                    />
                ) : src === '' ? (
                    <button type="button" className="load-more glass-surface" onClick={beginAttempt}>
                        图片加载失败，重试
                    </button>
                ) : (
                    <span className="load-more glass-surface" role="status">
                        正在加载图片
                    </span>
                )}
            </div>
            <WindowCloseButton
                ref={closeButton}
                className="image-lightbox-close glass-surface"
                label="关闭图片预览"
                data-tooltip={undefined}
                onClick={onClose}
            />
            <div className="image-lightbox-toolbar glass-surface" role="group" aria-label="图片工具">
                {images.length > 1 && (
                    <>
                        <IconButton label="上一张" aria-disabled={!index} onClick={() => navigate(-1)}>
                            <LeftRegular size={ICON_SIZE.navigation} />
                        </IconButton>
                        <span className="image-lightbox-count" aria-live="polite">
                            <strong>{index + 1}</strong> / {images.length}
                        </span>
                        <IconButton
                            label="下一张"
                            aria-disabled={index === images.length - 1}
                            onClick={() => navigate(1)}
                        >
                            <RightRegular size={ICON_SIZE.navigation} />
                        </IconButton>
                        <span className="image-lightbox-divider" />
                    </>
                )}
                <IconButton label="缩小图片" aria-disabled={!zoom.canShrink} onClick={zoom.shrink}>
                    <ZoomOutRegular size={ICON_SIZE.zoom} />
                </IconButton>
                <IconButton className="image-lightbox-fit" label="使图片适应窗口" onClick={zoom.reset}>
                    <FullscreenRegular size={ICON_SIZE.action} />
                    {Math.round(zoom.scale * 100)}%
                </IconButton>
                <IconButton label="放大图片" aria-disabled={!zoom.canGrow} onClick={zoom.grow}>
                    <ZoomInRegular size={ICON_SIZE.zoom} />
                </IconButton>
            </div>
        </dialog>,
        // Keep the shell's glass settings while showModal puts the viewer in the top layer.
        initial.opener.closest('.app-shell') ?? document.body,
    );
}
