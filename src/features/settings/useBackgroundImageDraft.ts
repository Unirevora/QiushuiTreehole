import { useLayoutEffect, useRef, useState } from 'react';
import { usePreviewUrl } from '../../lib/mediaResource';

const supportedImages = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const maxFileSize = 24 * 1024 * 1024;

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
    return new Promise<Blob | null>((resolve) => {
        canvas.toBlob((blob) => resolve(blob), type, quality);
    });
}

async function resizeBackground(file: File): Promise<Blob> {
    const canvas = document.createElement('canvas');
    const image = await createImageBitmap(file);
    try {
        const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas unavailable');
        context.fillStyle = '#f7f3ee';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
    } finally {
        image.close();
    }
    const webp = await canvasToBlob(canvas, 'image/webp', 0.78);
    if (webp?.type === 'image/webp') return webp;
    const jpeg = await canvasToBlob(canvas, 'image/jpeg', 0.76);
    if (jpeg) return jpeg;
    throw new Error('Failed to encode background');
}

export function useBackgroundImageDraft(background: string | null) {
    // undefined keeps the saved image, null requests removal, a Blob replaces it.
    const [draftImage, setDraftImage] = useState<Blob | null>();
    const previewUrl = usePreviewUrl(draftImage);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState('');
    const pendingFile = useRef<File | null>(null);

    useLayoutEffect(
        () => () => {
            pendingFile.current = null;
        },
        [],
    );

    const removeImage = () => {
        pendingFile.current = null;
        setProcessing(false);
        setError('');
        setDraftImage(background ? null : undefined);
    };

    const selectImage = async (file: File) => {
        setError('');
        if (!supportedImages.includes(file.type) || file.size > maxFileSize) {
            setError('请选择 24 MB 以内的 JPG、PNG、WebP 或 AVIF 图片。');
            return;
        }
        pendingFile.current = file;
        setProcessing(true);
        try {
            const resized = await resizeBackground(file);
            if (pendingFile.current === file) setDraftImage(resized);
        } catch {
            if (pendingFile.current === file) setError('无法读取这张图片，请尝试其他文件。');
        } finally {
            if (pendingFile.current === file) {
                pendingFile.current = null;
                setProcessing(false);
            }
        }
    };

    return {
        draftImage,
        preview: draftImage === undefined ? background : previewUrl,
        removing: Boolean(background) && draftImage === null,
        accept: supportedImages.join(','),
        processing,
        error,
        selectImage,
        removeImage,
    };
}
