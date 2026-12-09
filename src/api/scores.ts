import { normalizeScoreSheet, type RawScorePayload, type ScoreSheet } from '../lib/scores';
import { isDemo, waitForDemo } from './demo';
import { readCookie, requestEnvelope } from './transport';

/** 官方成绩页：需要短信验证时在官方页面完成，验证后回到秋水重新读取。 */
export function officialScoreUrl() {
    const token = readCookie('pku_token');
    return token ? `/web/webscore?token=${encodeURIComponent(token)}` : '/web/webscore';
}

export type ScoreSheetResult = { status: 'ready'; sheet: ScoreSheet } | { status: 'verification' };

interface ScorePayload {
    score?: RawScorePayload;
}

const demoScore: RawScorePayload = {
    success: true,
    xslb: 'bks',
    jbxx: { zxnj: '2023' },
    cjxx: [
        {
            kch: '1',
            kcmc: '高等数学',
            kclbmc: '必修',
            xnd: '2023',
            xq: '1',
            xf: '4',
            xqcj: '92',
            skjsxm: '1001-张三$数学科学学院$',
        },
        {
            kch: '2',
            kcmc: '程序设计基础',
            kclbmc: '必修',
            xnd: '2023',
            xq: '1',
            xf: '3',
            xqcj: '87',
            skjsxm: '1002-李四$信息科学技术学院$',
        },
        {
            kch: '3',
            kcmc: '大学英语',
            kclbmc: '必修',
            xnd: '2023',
            xq: '1',
            xf: '2',
            xqcj: '合格',
            skjsxm: '1003-王五$外国语学院$',
        },
        {
            kch: '4',
            kcmc: '中国近现代史纲要',
            kclbmc: '必修',
            xnd: '2023',
            xq: '2',
            xf: '2',
            xqcj: '81',
            skjsxm: '1004-赵六$马克思主义学院$',
        },
        {
            kch: '5',
            kcmc: '概率统计',
            kclbmc: '必修',
            xnd: '2023',
            xq: '2',
            xf: '3',
            xqcj: '63',
            skjsxm: '1007-吴九$数学科学学院$',
        },
        {
            kch: '6',
            kcmc: '学术写作',
            kclbmc: '选修',
            xnd: '2023',
            xq: '2',
            xf: '2',
            xqcj: '不合格',
            skjsxm: '1008-郑十$中国语言文学系$',
        },
        {
            kch: '7',
            kcmc: '数据分析与可视化',
            kclbmc: '选修',
            xnd: '2024',
            xq: '1',
            xf: '2',
            xqcj: '96',
            skjsxm: '1005-孙七$数学科学学院$',
        },
        {
            kch: '8',
            kcmc: '西方美术史',
            kclbmc: '选修',
            xnd: '2024',
            xq: '1',
            xf: '2',
            xqcj: '缓考',
            skjsxm: '1006-周八$艺术学院$',
        },
        {
            kch: '9',
            kcmc: '线性代数',
            kclbmc: '必修',
            xnd: '2024',
            xq: '1',
            xf: '3',
            xqcj: 'A-',
            skjsxm: '1009-冯十一$数学科学学院$',
        },
        {
            kch: '10',
            kcmc: '大学体育',
            kclbmc: '必修',
            xnd: '2024',
            xq: '1',
            xf: '1',
            xqcj: '52',
            skjsxm: '1010-陈十二$体育教研部$',
        },
    ],
};

/**
 * 读取成绩。成绩接口在业务失败时仍返回 200 信封，因此这里自行判断业务码：
 * `40077` 表示需要短信验证，交给官方页面处理；其余失败按错误抛出。
 */
export async function fetchScoreSheet(signal?: AbortSignal): Promise<ScoreSheetResult> {
    if (isDemo) {
        await waitForDemo(signal);
        return { status: 'ready', sheet: normalizeScoreSheet(demoScore) };
    }

    const envelope = await requestEnvelope<ScorePayload>('/course/score_v2', { signal });
    if (envelope.code === 40077) return { status: 'verification' };

    const score = envelope.data?.score;
    if (envelope.success !== true || !score) throw new Error(envelope.message || '成绩读取失败');
    if (score.success === false) throw new Error(score.errMsg || '成绩读取失败');

    return { status: 'ready', sheet: normalizeScoreSheet(score) };
}
