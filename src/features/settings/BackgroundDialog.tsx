import { useLayoutEffect, useRef, useState } from 'react';
import { ICON_SIZE } from '../../components/iconSizes';
import { Search2Regular } from '../../components/icons';
import { PkuEmblem } from '../../components/PkuEmblem';
import { Snowfall } from '../../components/Snowfall';
import { ToggleSwitch } from '../../components/ToggleSwitch';
import {
    backgroundEffectLimits,
    backgroundStyle,
    defaultBackgroundEffects,
    writeBackgroundEffects,
    type BackgroundEffects,
} from '../../lib/backgroundEffects';
import { saveCustomBackgroundBlob } from '../../lib/backgroundStore';
import { useMotionSettings } from '../../lib/motion';
import { PreferenceSaveActions } from './PreferenceSaveActions';
import { PreferenceSlider } from './PreferenceSlider';
import { SettingsDialog } from './SettingsDialog';

const supportedImages = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const maxFileSize = 24 * 1024 * 1024;
const effectSliders = [
    { key: 'controlBlur', label: '控件模糊', unit: ' px' },
    { key: 'backgroundBlur', label: '背景模糊', unit: ' px' },
    { key: 'transparency', label: '背景淡化', unit: '%' },
] as const;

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
    const pendingFile = useRef<File | null>(null);
    const [draftEffects, setDraftEffects] = useState(effects);
    const [draftImage, setDraftImage] = useState<Blob | null>();
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [processing, setProcessing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const preview = draftImage === undefined ? background : previewUrl;
    const { systemReducedMotion, reducedMotion, snowing } = useMotionSettings(draftEffects);

    useLayoutEffect(() => {
        const url = draftImage ? URL.createObjectURL(draftImage) : null;
        setPreviewUrl(url);
        return () => {
            if (url) URL.revokeObjectURL(url);
        };
    }, [draftImage]);

    const saveBackground = async (reset: boolean) => {
        const image = reset ? null : draftImage;
        const nextEffects = reset ? defaultBackgroundEffects : draftEffects;
        if (reset) {
            pendingFile.current = null;
            setProcessing(false);
        }
        setSaving(true);
        setError('');
        try {
            if (image !== undefined) {
                onChange(await saveCustomBackgroundBlob(image));
                setDraftImage(undefined);
            }
            if (reset || nextEffects !== effects) {
                writeBackgroundEffects(nextEffects);
                onEffectsChange(nextEffects);
            }
            if (reset) setDraftEffects(nextEffects);
            else onClose();
        } catch {
            setError('保存失败，请检查浏览器存储空间或选择较小的图片。');
        } finally {
            setSaving(false);
        }
    };

    const updateEffect = <K extends keyof BackgroundEffects>(name: K, value: BackgroundEffects[K]) => {
        setDraftEffects((current) => ({ ...current, [name]: value }));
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
            if (pendingFile.current === file && dialog.current?.open) setDraftImage(resized);
        } catch {
            if (pendingFile.current === file) setError('无法读取这张图片，请尝试其他文件。');
        } finally {
            if (pendingFile.current === file) {
                pendingFile.current = null;
                setProcessing(false);
            }
        }
    };

    return (
        <SettingsDialog
            title="背景与动画"
            titleId="background-title"
            closeLabel="关闭背景与动画"
            dialogRef={dialog}
            dismissible={!saving}
            onClose={onClose}
            footer={
                <PreferenceSaveActions
                    onClose={onClose}
                    onReset={() => void saveBackground(true)}
                    onSave={() => void saveBackground(false)}
                    busy={saving}
                    disabled={processing}
                />
            }
        >
            <div className="preference-stack">
                <section className="preference-section" aria-labelledby="background-preview-title">
                    <div className="background-image-actions">
                        <h3 className="preference-label" id="background-preview-title">
                            背景预览
                        </h3>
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
                    <div
                        className="background-preview"
                        role="img"
                        aria-label="背景与动画实时预览"
                        data-snow={snowing || undefined}
                        style={backgroundStyle(draftEffects)}
                    >
                        {preview ? (
                            <img className="background-preview-image" src={preview} alt="" />
                        ) : (
                            <>
                                <div className="background-preview-image is-sample" />
                                <PkuEmblem className="background-preview-emblem" />
                            </>
                        )}
                        {snowing && <Snowfall />}
                        <div className="background-preview-control" aria-hidden="true">
                            <Search2Regular size={ICON_SIZE.action} />
                            控件预览
                        </div>
                    </div>
                </section>
                <fieldset className="preference-fieldset background-adjustments" disabled={saving}>
                    <legend>背景与控件效果</legend>
                    {effectSliders.map(({ key, label, unit }) => (
                        <PreferenceSlider
                            key={key}
                            label={label}
                            value={draftEffects[key]}
                            max={backgroundEffectLimits[key]}
                            unit={unit}
                            onChange={(value) => updateEffect(key, value)}
                        />
                    ))}
                </fieldset>
                <fieldset className="preference-fieldset" disabled={saving}>
                    <legend>动画效果</legend>
                    <div className="background-motion-options">
                        <ToggleSwitch
                            checked={draftEffects.animations}
                            onChange={(value) => updateEffect('animations', value)}
                        >
                            全局动画
                        </ToggleSwitch>
                        <ToggleSwitch
                            checked={draftEffects.snowfall}
                            disabled={reducedMotion}
                            onChange={(value) => updateEffect('snowfall', value)}
                        >
                            下雪效果
                        </ToggleSwitch>
                    </div>
                    {systemReducedMotion && (
                        <p className="preference-help" role="status">
                            系统已开启「减少动态效果」，动画和飘雪已暂停。
                        </p>
                    )}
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
