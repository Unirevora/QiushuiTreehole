import { Search2Regular } from '@mingcute/react/core-regular';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { saveCustomBackgroundBlob } from '../../lib/backgroundStore';
import { PreferenceSaveActions } from './PreferenceSaveActions';
import { PreferenceSlider } from './PreferenceSlider';
import { SettingsDialog } from './SettingsDialog';
import { ICON_SIZE } from '../../components/iconSizes';

const backgroundEffectsKey = 'qiushui-background-effects';
const supportedImages = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const maxFileSize = 24 * 1024 * 1024;
const maxBackgroundBlur = 32;
const maxControlBlur = 40;

export type BackgroundEffects = { transparency: number; backgroundBlur: number; controlBlur: number };
const defaultEffects: BackgroundEffects = { transparency: 37, backgroundBlur: 10, controlBlur: 22 };

function readEffect(value: unknown, max: number, fallback: number) {
    return typeof value === 'number' && Number.isFinite(value)
        ? Math.min(max, Math.max(0, Math.round(value)))
        : fallback;
}

export function readBackgroundEffects(): BackgroundEffects {
    try {
        const stored = JSON.parse(localStorage.getItem(backgroundEffectsKey) ?? 'null');
        return {
            transparency: readEffect(stored?.transparency, 100, defaultEffects.transparency),
            backgroundBlur: readEffect(
                stored?.backgroundBlur ?? stored?.blur,
                maxBackgroundBlur,
                defaultEffects.backgroundBlur,
            ),
            controlBlur: readEffect(stored?.controlBlur, maxControlBlur, defaultEffects.controlBlur),
        };
    } catch {
        return defaultEffects;
    }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
    return new Promise<Blob | null>((resolve) => {
        canvas.toBlob((blob) => resolve(blob), type, quality);
    });
}

async function resizeBackground(file: File): Promise<Blob> {
    const image = await createImageBitmap(file);
    try {
        const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas unavailable');
        context.fillStyle = '#f7f3ee';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const webp = await canvasToBlob(canvas, 'image/webp', 0.78);
        if (webp && webp.type === 'image/webp') return webp;
        const jpeg = await canvasToBlob(canvas, 'image/jpeg', 0.76);
        if (jpeg) return jpeg;
        throw new Error('Failed to encode background');
    } finally {
        image.close();
    }
}

export function BackgroundDialog({
    background,
    effects,
    onChange,
    onEffectsChange,
    onClose,
}: {
    background: string | null;
    effects: BackgroundEffects;
    onChange: (value: string | null) => void;
    onEffectsChange: (effects: BackgroundEffects) => void;
    onClose: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [draftEffects, setDraftEffects] = useState(effects);
    const [draftImage, setDraftImage] = useState<Blob | null>();
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [processing, setProcessing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const preview = draftImage === undefined ? background : previewUrl;

    useEffect(() => {
        const url = draftImage ? URL.createObjectURL(draftImage) : null;
        setPreviewUrl(url);
        return () => {
            if (url) URL.revokeObjectURL(url);
        };
    }, [draftImage]);

    const saveBackground = async () => {
        setSaving(true);
        setError('');
        try {
            if (draftImage !== undefined) {
                onChange(await saveCustomBackgroundBlob(draftImage));
                setDraftImage(undefined);
            }
            if (draftEffects !== effects) {
                localStorage.setItem(backgroundEffectsKey, JSON.stringify(draftEffects));
                onEffectsChange(draftEffects);
            }
            onClose();
        } catch {
            setError('保存失败，请检查浏览器存储空间或选择较小的图片。');
        } finally {
            setSaving(false);
        }
    };

    const updateEffect = (name: keyof BackgroundEffects, value: number) => {
        setDraftEffects((current) => ({ ...current, [name]: value }));
    };

    const resetBackground = async () => {
        setSaving(true);
        setError('');
        try {
            onChange(await saveCustomBackgroundBlob(null));
            setDraftImage(undefined);
            setDraftEffects(defaultEffects);
            localStorage.setItem(backgroundEffectsKey, JSON.stringify(defaultEffects));
            onEffectsChange(defaultEffects);
        } catch {
            setError('保存失败，请检查浏览器存储空间或选择较小的图片。');
        } finally {
            setSaving(false);
        }
    };

    const selectImage = async (file: File) => {
        setError('');
        if (!supportedImages.includes(file.type) || file.size > maxFileSize) {
            setError('请选择 24 MB 以内的 JPG、PNG、WebP 或 AVIF 图片。');
            return;
        }
        setProcessing(true);
        try {
            const resized = await resizeBackground(file);
            if (dialog.current?.open) setDraftImage(resized);
        } catch {
            setError('无法读取这张图片，请尝试其他文件。');
        } finally {
            setProcessing(false);
        }
    };

    return (
        <SettingsDialog
            title="自定义背景"
            titleId="background-title"
            closeLabel="关闭背景设置"
            dialogRef={dialog}
            dismissible={!saving}
            onClose={onClose}
            footer={
                <PreferenceSaveActions
                    onClose={onClose}
                    onReset={() => void resetBackground()}
                    onSave={() => void saveBackground()}
                    busy={saving}
                    disabled={processing}
                />
            }
        >
            <div className="preference-stack">
                <section className="preference-section" aria-labelledby="background-preview-title">
                    <h3 className="preference-label" id="background-preview-title">
                        背景预览
                    </h3>
                    <div
                        className="background-preview"
                        role="img"
                        aria-label="背景与控件实时预览"
                        style={
                            {
                                '--background-blur': `${draftEffects.backgroundBlur}px`,
                                '--background-opacity': 1 - draftEffects.transparency / 100,
                                '--control-blur': `${draftEffects.controlBlur}px`,
                            } as CSSProperties
                        }
                    >
                        {preview ? (
                            <img className="background-preview-image" src={preview} alt="" />
                        ) : (
                            <div className="background-preview-image is-sample" />
                        )}
                        <div className="background-preview-details" aria-hidden="true" />
                        <div className="background-preview-control" aria-hidden="true">
                            <Search2Regular size={ICON_SIZE.action} />
                            控件预览
                        </div>
                    </div>
                    <div className="background-image-actions">
                        <label className="background-file secondary-button">
                            <span>{preview ? '更换图片' : '选择图片'}</span>
                            <input
                                type="file"
                                accept={supportedImages.join(',')}
                                disabled={processing || saving}
                                onChange={(event) => {
                                    const file = event.currentTarget.files?.[0];
                                    event.currentTarget.value = '';
                                    if (file) void selectImage(file);
                                }}
                            />
                        </label>
                        {preview && (
                            <button
                                className="secondary-button"
                                type="button"
                                disabled={processing || saving}
                                onClick={() => setDraftImage(null)}
                            >
                                移除背景
                            </button>
                        )}
                    </div>
                </section>
                <fieldset className="preference-fieldset" disabled={saving}>
                    <legend>背景与控件效果</legend>
                    <PreferenceSlider
                        label="控件模糊"
                        value={draftEffects.controlBlur}
                        max={maxControlBlur}
                        unit=" px"
                        onChange={(value) => updateEffect('controlBlur', value)}
                    />
                    <PreferenceSlider
                        label="背景模糊"
                        value={draftEffects.backgroundBlur}
                        max={maxBackgroundBlur}
                        unit=" px"
                        onChange={(value) => updateEffect('backgroundBlur', value)}
                    />
                    <PreferenceSlider
                        label="背景淡化"
                        value={draftEffects.transparency}
                        max={100}
                        unit="%"
                        onChange={(value) => updateEffect('transparency', value)}
                    />
                </fieldset>
                {processing && (
                    <p className="preference-help" role="status">
                        正在处理图片…
                    </p>
                )}
                {error && (
                    <p className="preference-help preference-error" role="alert">
                        {error}
                    </p>
                )}
            </div>
        </SettingsDialog>
    );
}
