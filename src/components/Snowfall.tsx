import { useEffect, useLayoutEffect, useRef } from 'react';
import { defaultBackgroundEffects } from '../lib/backgroundEffects';

// Cache both shapes so the animation only needs to move small images.
function snowflake(crystal: boolean, light: boolean) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 48;
    const context = sprite.getContext('2d')!;
    context.translate(24, 24);
    context.shadowColor = light ? 'rgba(53, 90, 129, 0.68)' : 'rgba(66, 107, 148, 0.48)';
    context.shadowBlur = light ? 4 : 6;
    context.shadowOffsetY = 2;
    if (crystal) {
        context.lineCap = 'round';
        context.lineJoin = 'round';
        for (let arm = 0; arm < 6; arm++) {
            context.moveTo(0, 0);
            context.lineTo(0, 16);
            context.moveTo(-5, 12);
            context.lineTo(0, 8);
            context.lineTo(5, 12);
            context.rotate(Math.PI / 3);
        }
        if (light) {
            context.strokeStyle = '#94b3cc';
            context.lineWidth = 5;
            context.stroke();
            context.shadowBlur = 0;
            context.shadowColor = 'transparent';
        }
        context.strokeStyle = 'white';
        context.lineWidth = light ? 2.6 : 3.5;
        context.stroke();
    } else {
        context.shadowOffsetY = 2;
        context.shadowBlur = 6;
        const gradient = context.createRadialGradient(-2, -3, 2, 0, 0, 16);
        gradient.addColorStop(0, light ? '#e4f1fe' : '#fff');
        gradient.addColorStop(0.5, light ? '#c8dced' : '#f8fcff');
        gradient.addColorStop(1, 'rgba(203, 222, 242, 0)');
        context.fillStyle = gradient;
        context.fillRect(-16, -16, 32, 32);
    }
    return sprite;
}

function createFlake(index: number) {
    return {
        x: Math.random(),
        y: Math.random(),
        depth: Math.random(),
        phase: Math.random() * 2 * Math.PI,
        crystal: index % 9 === 0,
    };
}

export function Snowfall({ density }: { density: number }) {
    const ref = useRef<HTMLCanvasElement>(null);
    const intensity = useRef(density);
    useLayoutEffect(() => {
        intensity.current = density;
    }, [density]);

    useEffect(() => {
        const canvas = ref.current;
        const context = canvas?.getContext('2d');
        if (!canvas || !context) return;
        const sprites = [false, true].map((light) => ({
            powder: snowflake(false, light),
            crystal: snowflake(true, light),
        }));
        const flakes: ReturnType<typeof createFlake>[] = [];
        let width = 0;
        let height = 0;
        let area = 0;
        let frame: number | undefined;
        let last = 0;
        let time = 0;
        const draw = (now: number) => {
            frame = requestAnimationFrame(draw);
            if (now - last < 1000 / 30 - 1) return;
            const delta = Math.min((now - last) / 1000, 0.08);
            last = now;
            time += delta;
            context.clearRect(0, 0, width, height);
            const light = document.documentElement.dataset.treeholeTheme !== 'dark';
            const { powder, crystal } = sprites[light ? 1 : 0];
            // At the default density, preserve the original count and 240-flake limit.
            const base = Math.min(240, 10 + area * (light ? 1.42 : 1));
            const count = Math.max(
                1,
                Math.round((base * intensity.current) / defaultBackgroundEffects.snowDensity),
            );
            const wind = Math.sin(time * 0.45) * 16;
            for (let i = 0; i < count; i++) {
                const flake = (flakes[i] ??= createFlake(i));
                const { depth, phase } = flake;
                const size = (flake.crystal ? 15 + 5 * depth : 5 + depth * depth * 9) * (light ? 1.16 : 1);
                const sway = Math.sin(time * (0.8 + depth * 0.5) + phase);
                flake.y = (flake.y + (delta * (16 + 28 * depth)) / (height + size)) % 1;
                const x = flake.x * width + wind + sway * (6 + 12 * depth);
                const y = flake.y * (height + size) - size / 2;
                context.globalAlpha = (light ? 0.55 : 0.44) + depth * 0.45;
                if (flake.crystal) {
                    context.save();
                    context.translate(x, y);
                    context.rotate(phase + time * 0.3);
                    context.drawImage(crystal, -size / 2, -size / 2, size, size);
                    context.restore();
                } else {
                    context.drawImage(powder, x - size / 2, y - size / 2, size, size);
                }
            }
        };
        const observer = new ResizeObserver(([{ contentRect }]) => {
            ({ width, height } = contentRect);
            if (frame !== undefined) cancelAnimationFrame(frame);
            const scale = Math.min(window.devicePixelRatio, 2);
            canvas.width = Math.round(width * scale);
            canvas.height = Math.round(height * scale);
            context.scale(scale, scale);
            area = (width * height) / 8400;
            frame = area ? requestAnimationFrame(draw) : undefined;
        });
        observer.observe(canvas);
        return () => {
            if (frame !== undefined) cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, []);

    return <canvas ref={ref} className="snowfall" aria-hidden="true" />;
}
