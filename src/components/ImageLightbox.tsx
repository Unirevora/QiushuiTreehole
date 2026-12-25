import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { fetchCommentImage } from '../api';
import { prefersReducedMotion, sheetTiming } from '../lib/motion';
import { IconButton } from './IconButton';
import { FullscreenRegular, LeftRegular, RightRegular, ZoomInRegular, ZoomOutRegular } from './icons';
import { ICON_SIZE } from './iconSizes';
import { useImageZoom } from './useImageZoom';
import { WindowCloseButton } from './WindowCloseButton';

type Picture = { id: number; src: string; alt: string };

function useOriginal({ id, src }: Picture, legacy: boolean) {
    const [original, setOriginal] = useState<{ id: number; url: string }>();
    useEffect(() => {
        if (legacy) return;
        const controller = new AbortController();
        let objectUrl = '';
        setOriginal(undefined);
        void fetchCommentImage(id, controller.signal, true)
            .then(async (url) => {
                if (!url) return;
                if (controller.signal.aborted) return URL.revokeObjectURL(url);
                objectUrl = url;
                const full = new Image();
                full.src = url;
                await full.decode();
                if (!controller.signal.aborted) setOriginal({ id, url });
            })
            .catch(() => undefined);
        return () => {
            controller.abort();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [id, legacy]);
    return original?.id === id ? original.url : src;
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
    initial,
    legacy,
    onClose,
}: {
    images: Picture[];
    initial: { id: number; opener: HTMLImageElement };
    legacy: boolean;
    onClose: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [id, setId] = useState(initial.id);
    const opening = useRef(true);
    const index = images.findIndex((item) => item.id === id);
    const picture = images[index];
    const src = useOriginal(picture, legacy);
    const zoom = useImageZoom(dialog);

    useLayoutEffect(() => {
        const layer = dialog.current!;
        layer.showModal();
        return () => layer.close();
    }, []);

    const navigate = (step: number) => {
        const next = images[index + step];
        if (!next) return;
        opening.current = false;
        zoom.reset();
        setId(next.id);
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
            </div>
            <WindowCloseButton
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
