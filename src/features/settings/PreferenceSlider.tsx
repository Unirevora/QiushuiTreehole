import { memo, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

const pitch = 6;

const TickScale = memo(function TickScale({ progress }: { progress: number }) {
    const scale = useRef<HTMLSpanElement>(null);
    const [intervals, setIntervals] = useState(40);
    useLayoutEffect(() => {
        const element = scale.current!;
        const update = () => setIntervals(Math.max(1, Math.round(element.clientWidth / pitch)));
        const observer = new ResizeObserver(update);
        observer.observe(element);
        update();
        return () => observer.disconnect();
    }, []);

    const current = Math.round(progress * intervals);
    return (
        <span
            ref={scale}
            className="slider-scale"
            aria-hidden="true"
            style={{ '--pitch': `${pitch}px` } as CSSProperties}
        >
            {Array.from({ length: intervals + 1 }, (_, index) => {
                const fraction = index / intervals;
                return (
                    <span
                        key={index}
                        className="slider-tick"
                        data-filled={index <= current}
                        data-current={index === current}
                        style={{ '--fraction': fraction } as CSSProperties}
                    />
                );
            })}
        </span>
    );
});

export function PreferenceSlider({
    label,
    value,
    min = 0,
    max,
    step = 1,
    defaultValue,
    disabled,
    unit = '',
    className,
    onChange,
}: {
    label: string;
    value: number;
    min?: number;
    max: number;
    step?: number;
    defaultValue?: number;
    disabled?: boolean;
    unit?: string;
    className?: string;
    onChange: (value: number) => void;
}) {
    const id = useId();
    const [entry, setEntry] = useState<string>();
    const cancelled = useRef(false);
    const reset = () => {
        if (disabled || defaultValue === undefined) return;
        setEntry(undefined);
        onChange(defaultValue);
    };
    const hint = defaultValue === undefined ? undefined : `双击恢复默认值 ${defaultValue}${unit}`;
    return (
        <div className={className ? `preference-slider ${className}` : 'preference-slider'}>
            <label htmlFor={id}>{label}</label>
            <span className="slider-value" title={hint}>
                <input
                    type="number"
                    aria-label={`${label}数值`}
                    min={min}
                    max={max}
                    step={step}
                    inputMode={step < 1 ? 'decimal' : 'numeric'}
                    value={entry ?? value}
                    disabled={disabled}
                    onFocus={(event) => {
                        cancelled.current = false;
                        event.currentTarget.select();
                    }}
                    onChange={(event) => setEntry(event.currentTarget.value)}
                    onDoubleClick={reset}
                    onKeyDown={(event) => {
                        if (event.key !== 'Escape' && event.key !== 'Enter') return;
                        event.preventDefault();
                        event.stopPropagation();
                        cancelled.current = event.key === 'Escape';
                        event.currentTarget.blur();
                    }}
                    onBlur={(event) => {
                        const number = event.currentTarget.valueAsNumber;
                        if (!cancelled.current && entry !== undefined && Number.isFinite(number)) {
                            const rounded = min + Math.round((number - min) / step) * step;
                            const next = Number(Math.min(max, Math.max(min, rounded)).toFixed(4));
                            if (next !== value) onChange(next);
                        }
                        setEntry(undefined);
                    }}
                />
                <span aria-hidden="true">{unit.trim()}</span>
            </span>
            <div className="slider-track" title={hint}>
                <TickScale progress={(value - min) / (max - min)} />
                <input
                    id={id}
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    disabled={disabled}
                    onDoubleClick={reset}
                    aria-valuetext={unit ? `${value}${unit}` : undefined}
                    onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
                />
            </div>
        </div>
    );
}
