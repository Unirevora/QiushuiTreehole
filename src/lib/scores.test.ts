import { expect, test } from 'vitest';
import { formatDepartments, formatScore, formatTeacher, gradePointOf, normalizeScoreSheet } from './scores';

const undergraduate = {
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
            jd: '4.0',
            skjsxm: '',
        },
        {
            kch: '2',
            kcmc: '大学英语',
            kclbmc: '必修',
            xnd: '2023',
            xq: '2',
            xf: '2',
            xqcj: '合格',
            skjsxm: '1001-张三$数学科学学院$',
        },
        {
            kch: '3',
            kcmc: '体育',
            kclbmc: '选修',
            xnd: '2022',
            xq: '2',
            xf: '1',
            xqcj: '85',
            skjsxm: '2002-李四$体育教研部$,2003-王五$体育教研部$',
        },
    ],
};

test('groups courses by semester, newest first', () => {
    const sheet = normalizeScoreSheet(undergraduate);
    expect(sheet.semesters.map((semester) => semester.title)).toEqual([
        '2024年春季',
        '2023年秋季',
        '2023年春季',
    ]);
    expect(sheet.semesters[1].courses[0].name).toBe('高等数学');
});

test('keeps official wording for graded results and teacher fields', () => {
    const sheet = normalizeScoreSheet(undergraduate);
    const [english, math, sport] = [
        sheet.semesters[0].courses[0],
        sheet.semesters[1].courses[0],
        sheet.semesters[2].courses[0],
    ];
    expect(english.score).toBe('通过');
    expect(english.graded).toBe(false);
    expect(english.teacher).toBe('张三');
    expect(english.department).toBe('数学科学学院');
    expect(math.teacher).toBe('');
    expect(math.department).toBe('');
    expect(sport.teacher).toBe('李四、王五');
    expect(sport.department).toBe('体育教研部');
    expect(math.gradePoint).toBe('3.88');
    expect(math.graded).toBe(true);
    expect(math.credit).toBe('4');
});

test('shows grade points for every enrolment year and for graduate students', () => {
    const current = normalizeScoreSheet({ ...undergraduate, jbxx: { zxnj: '2025' } });
    expect(current.semesters[1].courses[0].gradePoint).toBe('3.88');
    expect(current.semesters[1].gpa).toBe('3.88');

    const graduate = normalizeScoreSheet({
        xslb: 'yjs',
        jbxx: { zxnj: '2025' },
        scoreLists: [{ kch: '9', kcmc: '专题研讨', kclb: '必修', xnd: '2024', xq: '1', xf: '3', cj: '90' }],
    });
    expect(graduate.semesters[0].courses[0].gradePoint).toBe('3.81');
    expect(graduate.semesters[0].gpa).toBe('3.81');
});

test('computes grade points and semester GPA with the official formula', () => {
    expect(gradePointOf('100')).toBe(4);
    expect(gradePointOf('60')).toBe(1);
    expect(gradePointOf('92')).toBeCloseTo(3.88, 3);
    expect(gradePointOf('59')).toBeNull();
    expect(gradePointOf('合格')).toBeNull();
    expect(gradePointOf('A-')).toBe(3.7);
    expect(gradePointOf('F')).toBeNull();

    const sheet = normalizeScoreSheet({
        cjxx: [
            { kcmc: '甲', xnd: '2024', xq: '1', xf: '4', xqcj: '90' },
            { kcmc: '乙', xnd: '2024', xq: '1', xf: '2', xqcj: '80' },
            { kcmc: '丙', xnd: '2024', xq: '1', xf: '3', xqcj: '合格' },
        ],
    });
    expect(sheet.semesters[0].courses[2].gradePoint).toBe('');
    expect(sheet.semesters[0].gpa).toBe('3.63');
});

test('reads graduate fields and tolerates missing terms', () => {
    const sheet = normalizeScoreSheet({
        xslb: 'yjs',
        scoreLists: [{ kch: '9', kcmc: '专题研讨', kclb: '必修', xnd: '2024', xq: '1', xf: '3', cj: '90' }],
    });
    expect(sheet.semesters[0].courses[0]).toMatchObject({ category: '必修', score: '90', credit: '3' });

    const unknown = normalizeScoreSheet({ cjxx: [{ kcmc: '未知学期课程' }] });
    expect(unknown.semesters[0].title).toBe('学期未知');
    expect(unknown.semesters[0].courses[0].name).toBe('未知学期课程');
});

test('translates official grade codes without converting numbers', () => {
    expect(formatScore('合格')).toBe('通过');
    expect(formatScore('不合格')).toBe('未通过');
    expect(formatScore('缓考')).toBe('缓考');
    expect(formatScore('W')).toBe('退课');
    expect(formatScore('88')).toBe('88');
    expect(formatTeacher('')).toBe('');
    expect(formatTeacher('王老师')).toBe('王老师');
    expect(formatDepartments('1001-张三$数学科学学院$')).toBe('数学科学学院');
    expect(formatDepartments('王老师')).toBe('');
});
