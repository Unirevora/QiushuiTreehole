import { PaletteRegular } from '@mingcute/react/core-regular';
import {
    useCallback,
    useEffect,
    useId,
    useRef,
    useState,
    type CSSProperties,
    type PointerEvent,
} from 'react';
import { ICON_SIZE } from '../../components/iconSizes';
import { normalizeThemeColor, themeColorFromHsv, themeColorHsv } from '../../lib/themeColor';
import { useAnchoredLayer } from '../../lib/useAnchoredLayer';
import { PreferenceSlider } from './PreferenceSlider';

const clampChannel = (value: number) => Math.max(0, Math.min(1, value));

export function ThemeColorPicker({
    color,
    selected,
    onChange,
}: {
    color: string;
    selected: boolean;
    onChange: (color: string) => void;
}) {
    const id = useId();
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const plane = useRef<HTMLButtonElement>(null);
    const [open, setOpen] = useState(false);
    const anchor = useAnchoredLayer(trigger, open);
    const [entry, setEntry] = useState<string>();
    const [[hue, saturation, value], setHsv] = useState(() => themeColorHsv(color));
    const valid = entry === undefined || normalizeThemeColor(entry) !== null;

    useEffect(() => {
        if (open) plane.current?.focus({ preventScroll: true });
    }, [open]);

    const close = useCallback(() => {
        setOpen(false);
        setEntry(undefined);
    }, []);

    useEffect(() => {
        if (!open) return;
        const outside = (event: globalThis.PointerEvent) => {
            if (root.current?.contains(event.target as Node)) return;
            close();
        };
        document.addEventListener('pointerdown', outside);
        return () => document.removeEventListener('pointerdown', outside);
    }, [open, close]);

    const select = (nextHue: number, nextSaturation: number, nextValue: number) => {
        setHsv([nextHue, nextSaturation, nextValue]);
        setEntry(undefined);
        onChange(themeColorFromHsv(nextHue, nextSaturation, nextValue));
    };

    const selectPoint = (event: PointerEvent<HTMLButtonElement>) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        select(
            hue,
            clampChannel((event.clientX - bounds.left) / bounds.width),
            clampChannel(1 - (event.clientY - bounds.top) / bounds.height),
        );
    };

    return (
        <div
            className="theme-picker"
            ref={root}
            onBlur={(event) => {
                if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
                    close();
            }}
            onKeyDown={(event) => {
                if (event.key !== 'Escape' || !open) return;
                event.preventDefault();
                event.stopPropagation();
                close();
                trigger.current?.focus({ preventScroll: true });
            }}
        >
            <button
                type="button"
                className="preference-choice theme-picker-trigger"
                aria-expanded={open}
                aria-pressed={selected}
                aria-controls={open ? id : undefined}
                ref={trigger}
                onClick={() => (open ? close() : setOpen(true))}
            >
                <span className="theme-color-current" style={{ backgroundColor: color }}>
                    <PaletteRegular size={ICON_SIZE.action} aria-hidden="true" />
                </span>
                <span>自定义颜色</span>
                <span className="theme-picker-value">{color.toUpperCase()}</span>
            </button>
            {open && anchor && (
                <div
                    className="popover theme-picker-popover"
                    id={id}
                    role="group"
                    aria-label="自定义取色器"
                    style={anchor ? { left: anchor.left, top: anchor.top, width: anchor.width } : undefined}
                >
                    <button
                        type="button"
                        ref={plane}
                        className="theme-color-plane"
                        aria-label="饱和度与明度，使用方向键微调"
                        aria-describedby={`${id}-value`}
                        style={
                            {
                                '--picker-hue': themeColorFromHsv(hue, 1, 1),
                                '--picker-x': `${saturation * 100}%`,
                                '--picker-y': `${(1 - value) * 100}%`,
                            } as CSSProperties
                        }
                        onPointerDown={(event) => {
                            if (event.button !== 0) return;
                            event.currentTarget.setPointerCapture(event.pointerId);
                            selectPoint(event);
                        }}
                        onPointerMove={(event) => {
                            if (event.currentTarget.hasPointerCapture(event.pointerId)) selectPoint(event);
                        }}
                        onKeyDown={(event) => {
                            const step = event.shiftKey ? 0.1 : 0.02;
                            const delta = {
                                ArrowLeft: [-step, 0],
                                ArrowRight: [step, 0],
                                ArrowUp: [0, step],
                                ArrowDown: [0, -step],
                            }[event.key];
                            if (!delta) return;
                            event.preventDefault();
                            select(hue, clampChannel(saturation + delta[0]), clampChannel(value + delta[1]));
                        }}
                    >
                        <span aria-hidden="true" />
                    </button>
                    <PreferenceSlider
                        className="theme-picker-hue"
                        label="色相"
                        value={Math.min(359, Math.round(hue))}
                        max={359}
                        unit="°"
                        onChange={(nextHue) => select(nextHue, saturation, value)}
                    />
                    <div className="theme-color-field">
                        <label htmlFor={`${id}-hex`}>色值</label>
                        <input
                            id={`${id}-hex`}
                            className="preference-input"
                            value={entry ?? color.toUpperCase()}
                            maxLength={7}
                            spellCheck={false}
                            autoComplete="off"
                            aria-invalid={!valid}
                            onChange={(event) => {
                                const next = event.currentTarget.value.trim();
                                const normalized = normalizeThemeColor(next);
                                setEntry(next);
                                if (normalized) {
                                    setHsv(themeColorHsv(normalized));
                                    onChange(normalized);
                                }
                            }}
                        />
                        <output className="visually-hidden" id={`${id}-value`}>
                            {color}
                        </output>
                    </div>
                    {!valid && (
                        <p className="preference-help preference-error">请输入完整色值，例如 #A43125。</p>
                    )}
                </div>
            )}
        </div>
    );
}
