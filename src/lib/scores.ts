/**
 * 成绩数据归一化。
 *
 * 只做字段读取与分组排序。绩点与学期 GPA 按官方成绩页的算法计算，
 * 不受年级限制：官方页面只是对 2025 级及之后、研究生隐藏了同一套结果。
 */

export interface RawScoreCourse {
    kch?: string;
    kcmc?: string;
    kclb?: string;
    kclbmc?: string;
    xnd?: string | number;
    xq?: string | number;
    xf?: string | number;
    cj?: string | number;
    xqcj?: string | number;
    jd?: string | number;
    skjsxm?: string;
    xslb?: string;
}

export interface RawScorePayload {
    success?: boolean;
    errMsg?: string;
    xslb?: string;
    jbxx?: { zxnj?: string | number };
    cjxx?: RawScoreCourse[];
    scoreLists?: RawScoreCourse[];
    gpa?: { gpa?: string | number };
}

export interface ScoreCourse {
    id: string;
    name: string;
    category: string;
    /** 任课教师姓名，多名教师以顿号分隔。 */
    teacher: string;
    /** 任课教师所属学院，多个学院以顿号分隔。 */
    department: string;
    credit: string;
    /** 学分数值，仅用于学期汇总；缺失时为 `NaN`。 */
    creditValue: number;
    /** 原始成绩文本；等级成绩已翻译为「通过」「缓考」等官方用词。 */
    score: string;
    /** 按官方算法由成绩换算的课程绩点；无绩点的等级成绩为空。 */
    gradePoint: string;
    /** 绩点数值，仅用于学期 GPA 加权；无绩点时为 `null`。 */
    gradePointValue: number | null;
    /** 不及格成绩单独着色，不能因绩点为空而与通过、缓考混淆。 */
    failing: boolean;
    /** 有实际成绩（百分制或等级制），隐藏成绩时需要遮盖；通过、未通过等状态保持可见。 */
    graded: boolean;
    /** 官方总学分口径：通过、免修或有绩点的课程才计入学分。 */
    countsForCredits: boolean;
    year: number;
    semester: number;
    /** 研究生字段口径不同（`cj`/`kclb`），仅用于内部判断。 */
    graduate: boolean;
}

export interface ScoreSemester {
    key: string;
    title: string;
    year: number;
    semester: number;
    /** 按官方口径统计的学期总学分。 */
    credits: string;
    /** 按官方算法对学期内课程加权平均得到的 GPA。 */
    gpa: string;
    /** GPA 数值，供配色使用；没有可计分课程时为 `null`。 */
    gpaValue: number | null;
    courses: ScoreCourse[];
}

export interface ScoreSheet {
    semesters: ScoreSemester[];
}

/** 官方等级成绩用词表。 */
const SCORE_LABELS = new Map<string, string>([
    ['P', '通过'],
    ['NP', '未通过'],
    ['EX', '免修'],
    ['IP', '跨学期'],
    ['I', '缓考'],
    ['W', '退课'],
]);

/** 官方把中文等级成绩转成代码时使用的映射。 */
const SCORE_CODES = new Map<string, string>([
    ['合格', 'P'],
    ['不合格', 'NP'],
    ['缓考', 'I'],
    ['免修', 'EX'],
]);

/** 官方等级成绩对应的绩点；`null` 表示不计入 GPA。 */
const GRADE_POINTS = new Map<string, number | null>([
    ['P', null],
    ['NP', null],
    ['EX', null],
    ['IP', null],
    ['I', null],
    ['W', null],
    ['A+', 4],
    ['A', 4],
    ['A-', 3.7],
    ['B+', 3.3],
    ['B', 3],
    ['B-', 2.7],
    ['C+', 2.3],
    ['C', 2],
    ['C-', 1.7],
    ['D+', 1.3],
    ['D', 1],
    ['F', null],
]);

const TEACHER_PATTERN = /^[^-]+-([^$]+)\$([^$]*)\$([^$]*)$/;

const SEMESTER_LABELS = new Map<number, string>([
    [1, '秋季'],
    [2, '春季'],
    [3, '暑假'],
]);

/** 不计分的成绩代码：通过、未通过、免修、跨学期、缓考、退课。 */
const UNGRADED_CODES = new Set(['P', 'NP', 'EX', 'IP', 'I', 'W']);

function text(value: string | number | undefined) {
    return value === undefined || value === null ? '' : String(value).trim();
}

function numberOf(value: string | number | undefined) {
    const parsed = typeof value === 'number' ? value : parseInt(text(value), 10);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/** 官方数字格式：`toFixed` 后去掉末尾的 0 和小数点。 */
function formatNumber(value: number, digits: number) {
    return value.toFixed(digits).replace(/0+$/, '').replace(/\.$/, '');
}

/** 课程绩点的展示文本；官方页面保留两位小数，无绩点时为空。 */
function formatGradePoint(gradePoint: number | null) {
    return gradePoint === null ? '' : gradePoint.toFixed(2);
}

interface ParsedScore {
    /** 展示文本，等级成绩已翻译为官方用词。 */
    text: string;
    gradePoint: number | null;
    failing: boolean;
    graded: boolean;
    countsForCredits: boolean;
}

/** 一次解析出成绩的展示文本、绩点与计分口径，避免同一字段反复解析。 */
function parseScore(raw: string | number | undefined): ParsedScore {
    const source = text(raw);
    const code = SCORE_CODES.get(source) ?? source;
    const numeric = Number(code);
    const isNumeric = code !== '' && Number.isFinite(numeric);
    const gradePoint = isNumeric
        ? numeric >= 60
            ? 4 - (3 * (100 - numeric) ** 2) / 1600
            : null
        : (GRADE_POINTS.get(code) ?? null);
    return {
        text: SCORE_LABELS.get(code) ?? source,
        gradePoint,
        failing: code === 'NP' || code === 'F' || (isNumeric && numeric < 60),
        graded: isNumeric || !UNGRADED_CODES.has(code),
        countsForCredits: code === 'P' || code === 'EX' || gradePoint !== null,
    };
}

/** 官方课程绩点：百分制按 `4 - 3(100 - x)² / 1600` 换算，等级制查表，其余为无绩点。 */
export function gradePointOf(raw: string | number | undefined) {
    return parseScore(raw).gradePoint;
}

export function formatScore(raw: string | number | undefined) {
    return parseScore(raw).text;
}

/** 官方教师字段形如 `工号-姓名$单位$...`，多名教师以逗号分隔。 */
function teacherFields(raw: string | number | undefined) {
    const source = text(raw);
    if (!source) return { teacher: '', department: '' };
    const names: string[] = [];
    const departments: string[] = [];
    for (const entry of source.split(',')) {
        const matched = TEACHER_PATTERN.exec(entry);
        const name = matched ? matched[1] : entry;
        if (!name) continue;
        names.push(name);
        const department = matched ? matched[2] : '';
        if (department && !departments.includes(department)) departments.push(department);
    }
    return { teacher: names.join('、'), department: departments.join('、') };
}

export function formatTeacher(raw: string | number | undefined) {
    return teacherFields(raw).teacher;
}

export function formatDepartments(raw: string | number | undefined) {
    return teacherFields(raw).department;
}

function toCourse(payload: RawScorePayload, raw: RawScoreCourse, index: number): ScoreCourse {
    const graduate = payload.xslb === 'yjs' || text(raw.xslb) === 'yjs';
    const score = parseScore(graduate ? raw.cj : raw.xqcj);
    const { teacher, department } = teacherFields(raw.skjsxm);
    const credit = text(raw.xf);
    return {
        id: text(raw.kch) || `course-${index}`,
        name: text(raw.kcmc) || '（未命名课程）',
        category: text(graduate ? raw.kclb : raw.kclbmc),
        teacher,
        department,
        credit,
        creditValue: credit === '' ? Number.NaN : Number(credit),
        score: score.text,
        gradePoint: formatGradePoint(score.gradePoint),
        gradePointValue: score.gradePoint,
        failing: score.failing,
        graded: score.graded,
        countsForCredits: score.countsForCredits,
        year: numberOf(raw.xnd),
        semester: numberOf(raw.xq),
        graduate,
    };
}

function semesterTitle(year: number, semester: number) {
    if (Number.isNaN(year) || Number.isNaN(semester)) return '学期未知';
    const calendarYear = semester === 1 ? year : year + 1;
    const label = SEMESTER_LABELS.get(semester);
    return label ? `${calendarYear}年${label}` : `${calendarYear}年第 ${semester} 学期`;
}

interface SemesterGroup {
    semester: ScoreSemester;
    credits: number;
    gpaCredits: number;
    gpaTotal: number;
}

export function normalizeScoreSheet(score: RawScorePayload): ScoreSheet {
    const rawCourses =
        score.xslb === 'yjs'
            ? (score.scoreLists ?? score.cjxx ?? [])
            : (score.cjxx ?? score.scoreLists ?? []);
    const groups = new Map<string, SemesterGroup>();

    for (let index = 0; index < rawCourses.length; index += 1) {
        const course = toCourse(score, rawCourses[index], index);
        const key = `${course.year}-${course.semester}`;
        let group = groups.get(key);
        if (!group) {
            group = {
                semester: {
                    key,
                    title: semesterTitle(course.year, course.semester),
                    year: course.year,
                    semester: course.semester,
                    credits: '',
                    gpa: '',
                    gpaValue: null,
                    courses: [],
                },
                credits: 0,
                gpaCredits: 0,
                gpaTotal: 0,
            };
            groups.set(key, group);
        }
        group.semester.courses.push(course);
        if (!Number.isFinite(course.creditValue)) continue;
        if (course.countsForCredits) group.credits += course.creditValue;
        if (course.gradePointValue !== null) {
            group.gpaCredits += course.creditValue;
            group.gpaTotal += course.creditValue * course.gradePointValue;
        }
    }

    const semesters = [...groups.values()]
        .map(({ semester, credits, gpaCredits, gpaTotal }) => {
            semester.credits = credits ? formatNumber(credits, 1) : '';
            semester.gpaValue = gpaCredits ? gpaTotal / gpaCredits : null;
            semester.gpa = semester.gpaValue === null ? '' : formatNumber(semester.gpaValue, 2);
            return semester;
        })
        .sort((a, b) => (a.year !== b.year ? b.year - a.year : b.semester - a.semester));

    return { semesters };
}
