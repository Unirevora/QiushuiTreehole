import { useEffect, useRef } from 'react';

// Cache both shapes so the animation only needs to move small images.
function snowflake(crystal: boolean) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 48;
    const context = sprite.getContext('2d')!;
    context.translate(24, 24);
    context.shadowColor = 'rgba(66, 107, 148, 0.48)';
    context.shadowBlur = 6;
    context.shadowOffsetY = 2;
    if (crystal) {
        context.strokeStyle = 'white';
        context.lineWidth = 3.5;
        context.lineCap = 'round';
        for (let arm = 0; arm < 6; arm++) {
            context.moveTo(0, 0);
            context.lineTo(0, 16);
            context.moveTo(-5, 12);
            context.lineTo(0, 8);
            context.lineTo(5, 12);
            context.rotate(Math.PI / 3);
        }
        context.stroke();
    } else {
        const gradient = context.createRadialGradient(0, 0, 3, 0, 0, 16);
        gradient.addColorStop(0, 'white');
        gradient.addColorStop(0.55, 'rgba(248, 252, 255, 0.96)');
        gradient.addColorStop(1, 'rgba(221, 237, 250, 0)');
        context.fillStyle = gradient;
        context.fillRect(-16, -16, 32, 32);
    }
    return sprite;
}

export function Snowfall() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const context = canvas?.getContext('2d');
        if (!canvas || !context) return;
        const powder = snowflake(false);
        const crystal = snowflake(true);
        const flakes = Array.from({ length: 160 }, (_, i) => ({
            x: Math.random(),
            y: Math.random(),
            depth: Math.random(),
            phase: Math.random() * 2 * Math.PI,
            crystal: i % 11 === 0,
        }));
        let width = 0;
        let height = 0;
        let count = 0;
        const observer = new ResizeObserver(([{ contentRect }]) => {
            ({ width, height } = contentRect);
            const scale = Math.min(window.devicePixelRatio, 2);
            canvas.width = Math.round(width * scale);
            canvas.height = Math.round(height * scale);
            context.scale(scale, scale);
            count = Math.min(flakes.length, Math.round(10 + (width * height) / 8400));
        });
        observer.observe(canvas);

        let frame: number;
        let last = 0;
        let time = 0;
        const draw = (now: number) => {
            frame = requestAnimationFrame(draw);
            if (now - last < 1000 / 30 - 1) return;
            const delta = Math.min((now - last) / 1000, 0.08);
            last = now;
            time += delta;
            context.clearRect(0, 0, width, height);
            const wind = Math.sin(time * 0.45) * 16;
            for (let i = 0; i < count; i++) {
                const flake = flakes[i];
                const { depth, phase } = flake;
                const size = flake.crystal ? 15 + 5 * depth : 5 + depth * depth * 9;
                const sway = Math.sin(time * (0.8 + depth * 0.5) + phase);
                flake.y = (flake.y + (delta * (16 + 28 * depth)) / (height + size)) % 1;
                const x = flake.x * width + wind + sway * (6 + 12 * depth);
                const y = flake.y * (height + size) - size / 2;
                context.globalAlpha = 0.44 + depth * 0.45;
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
        frame = requestAnimationFrame(draw);
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, []);

    return <canvas ref={ref} className="snowfall" aria-hidden="true" />;
}
