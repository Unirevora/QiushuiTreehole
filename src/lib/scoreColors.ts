import type { CSSProperties } from 'react';

export interface ScoreTone {
    hue: number;
}

/** 官方色卡：60 分红、100 分绿，色相随成绩连续变化；不及格沿用官方的玫红。 */
const TONE_HUE = { low: 0, high: 120, failing: 340 };

/** 官方成绩页将绩点还原为百分制成绩，用于决定颜色。 */
function scoreOfGradePoint(gradePoint: number) {
    if (gradePoint >= 4) return 100;
    if (gradePoint < 1) return null;
    return (-40 * Math.sqrt(3) * Math.sqrt(4 - gradePoint) + 300) / 3;
}

/** 沿用官方色卡，饱和度由主题变量略微压低。 */
export function scoreTone(gradePoint: number | null, failing = false): ScoreTone | null {
    if (failing) return { hue: TONE_HUE.failing };
    if (gradePoint === null) return null;
    const score = scoreOfGradePoint(gradePoint);
    if (score === null) return null;
    const progress = Math.max(0, Math.min(1, (score - 60) / 40));
    return { hue: Math.round(TONE_HUE.low + (TONE_HUE.high - TONE_HUE.low) * progress) };
}

/** 由已算好的色阶生成内联样式，组件里只需计算一次色阶。 */
export function scoreToneStyle(tone: ScoreTone | null) {
    return tone ? ({ '--score-hue': tone.hue } as CSSProperties) : undefined;
}
