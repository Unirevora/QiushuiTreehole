import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

const pitch = 6;

function TickScale({ progress }: { progress: number }) {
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
}

export function PreferenceSlider({
    label,
    value,
    min = 0,
    max,
    unit = '',
    className,
    onChange,
}: {
    label: string;
    value: number;
    min?: number;
    max: number;
    unit?: string;
    className?: string;
    onChange: (value: number) => void;
}) {
    const id = useId();
    return (
        <div className={className ? `preference-slider ${className}` : 'preference-slider'}>
            <label htmlFor={id}>{label}</label>
            <output htmlFor={id}>
                {value}
                {unit}
            </output>
            <div className="slider-track">
                <TickScale progress={(value - min) / (max - min)} />
                <input
                    id={id}
                    type="range"
                    min={min}
                    max={max}
                    value={value}
                    aria-valuetext={unit ? `${value}${unit}` : undefined}
                    onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
                />
            </div>
        </div>
    );
}
