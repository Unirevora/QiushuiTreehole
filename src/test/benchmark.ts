import { mergeCommentPages } from '../features/comments/commentPages';
import { createFeedFilter, mergeFeedItems } from '../features/feed/feedItemsData';
import { createBlockingFilter } from '../lib/blockingWords';
import { matchesAdvancedQuery, normalizeSearchText, parseQuery, type ParsedQuery } from '../search';
import type { Hole, TreeholeComment } from '../types';

// Reference implementations mirror ae13509. No network waits, DOM work or simulated delays.
function oldAppend(holes: Hole[], next: Hole[]) {
    const byTime = (a: Hole, b: Hole) => Number(b.timestamp) - Number(a.timestamp);
    const byId = new Map<number, Hole>();
    for (const hole of next) byId.set(hole.pid, hole);
    const incoming = [...byId.values()].sort(byTime);
    const known = new Set(holes.map((hole) => hole.pid));
    return [...holes, ...incoming.filter((hole) => !known.has(hole.pid))].sort(byTime);
}

function oldComments(first: TreeholeComment[], pages: TreeholeComment[][]) {
    let current = first;
    for (const items of pages) {
        const known = new Set(current.map((item) => item.cid));
        current = [...current, ...items.filter((item) => !known.has(item.cid))];
    }
    return current;
}

// a5024ee used a position cache and scanned the entire word list on each draft change.
function previousFilter(query: ParsedQuery, blocking: ReturnType<typeof createBlockingFilter>) {
    const hideBlocked = blocking.hasHiddenRules;
    const slots: { text: string; include: boolean }[] = [];
    return (holes: Hole[]) => {
        const visible: Hole[] = [];
        for (let i = 0; i < holes.length; i++) {
            const hole = holes[i];
            let slot = slots[i];
            if (!slot || slot.text !== hole.text) {
                slot = slots[i] = { text: hole.text, include: matchesAdvancedQuery(hole.text, query) };
            }
            if (slot.include && (!hideBlocked || !blocking.hides(hole))) visible.push(hole);
        }
        slots.length = holes.length;
        return visible;
    };
}

function previousMatches(holes: Hole[], words: string[]) {
    const rules = words
        .map((word) => ({ word, term: normalizeSearchText(word).trim() }))
        .filter(({ term }) => term);
    const matches = new WeakMap<Hole, { text: string; word?: string }>();
    return holes.map((hole) => {
        const cached = matches.get(hole);
        if (cached && cached.text === hole.text) return cached.word;
        const text = normalizeSearchText(hole.text);
        const word = rules.find(({ term }) => text.includes(term))?.word;
        matches.set(hole, { text: hole.text, word });
        return word;
    });
}

export async function runBenchmarks(log: (line: string) => void = console.log) {
    async function compare<T>(name: string, before: () => T[], after: () => T[]) {
        const reference = before();
        const result = after();
        if (JSON.stringify(result) !== JSON.stringify(reference)) {
            throw new Error(name + ' 结果或顺序不一致');
        }
        // Use equal-duration batches to resolve sub-millisecond operations on a coarse timer.
        function time(run: () => T[]) {
            let n = 0;
            const start = performance.now();
            do {
                if (run().length !== reference.length) throw new Error('结果不稳定');
                n++;
            } while (performance.now() - start < 20);
            return (performance.now() - start) / n;
        }
        const old: number[] = [];
        const next: number[] = [];
        time(before);
        time(after);
        for (let i = 0; i < 9; i++) {
            if (typeof window !== 'undefined') await new Promise((resolve) => setTimeout(resolve, 0));
            if (i % 2 === 0) old.push(time(before));
            next.push(time(after));
            if (i % 2 !== 0) old.push(time(before));
        }
        const median = (values: number[]) => values.sort((a, b) => a - b)[4];
        const a = median(old);
        const b = median(next);
        log(`${name}    ${a.toFixed(4)} → ${b.toFixed(4)} ms    ${(a / b).toFixed(2)}×`);
    }

    log('本地计算 · 9 轮中位数 · a5024ee → 当前');
    const query = parseQuery('选课 -:求购 -:广告 -:转让');
    const blocking = createBlockingFilter([], 'collapse');
    const posts = Array.from({ length: 1008 }, (_, i): Hole => ({
        pid: i + 1,
        timestamp: 1008 - i,
        text: `第${i}条 选课 ` + '秋天的燕园，ＡＩ 课程讨论与复习资料。'.repeat(12) + (i % 7 ? '' : '求购'),
        type: 'text',
        reply: 0,
        is_follow: 0,
        likenum: 0,
    }));
    const first = posts.slice(0, 8);
    const previous = posts.slice(0, 1000);
    const page = posts.slice(1000);
    await compare(
        '首屏排除词 · 8 帖冷启动',
        () => previousFilter(query, blocking)(first),
        () => createFeedFilter(query, blocking)(first),
    );
    for (const length of [30, 240, 900]) {
        const sample = previous.map((post) => ({
            ...post,
            text: post.text.repeat(4).slice(0, length - 2) + post.text.slice(-2),
        }));
        const before = previousFilter(query, blocking);
        const filter = createFeedFilter(query, blocking);
        before(sample);
        filter(sample);
        function likeOne() {
            const changed = sample.slice();
            changed[100] = { ...changed[100], is_praise: 1 };
            return changed;
        }
        await compare(
            `排除词 · 1000 帖中更新 1 帖 · 每帖 ${length} 字`,
            () => before(likeOne()),
            () => filter(likeOne()),
        );
    }

    const shifted = [{ ...first[0], pid: 2000, text: '新帖' }, ...previous];
    function moveRows(filter: (items: Hole[]) => Hole[]) {
        return () => {
            filter(previous);
            return filter(shifted);
        };
    }
    await compare(
        '排除词 · 1000 帖移除再插入首帖',
        moveRows(previousFilter(query, blocking)),
        moveRows(createFeedFilter(query, blocking)),
    );

    const words = Array.from(
        { length: 255 },
        (_, i) => ['课程表', '转让', '选课群', '报名'][i % 4] + i,
    ).concat('求购');
    for (const fresh of [true, false]) {
        const sample = () => (fresh ? previous.map((post) => ({ ...post })) : previous);
        await compare(
            `屏蔽词 · 256 词 × 1000 帖 · ${fresh ? '首次匹配' : '重编词表，正文已缓存'}`,
            () => previousMatches(sample(), words),
            () => sample().map(createBlockingFilter(words, 'collapse').match),
        );
    }

    const early = ['求购', '课程', ...words.slice(0, 254)];
    await compare(
        '屏蔽词 · 256 词 × 1000 帖 · 全部命中前两词，首次匹配',
        () =>
            previousMatches(
                previous.map((post) => ({ ...post })),
                early,
            ),
        () => previous.map((post) => ({ ...post })).map(createBlockingFilter(early, 'collapse').match),
    );

    log('历史对照 · ae13509 → 当前');
    await compare(
        '追加一页 · 1000 + 8 帖',
        () => oldAppend(previous, page),
        () => mergeFeedItems(previous, page),
    );
    for (const count of [2, 20, 200]) {
        const [start, ...pages] = Array.from({ length: count }, (_, p) =>
            Array.from({ length: 15 }, (_, i): TreeholeComment => ({
                cid: p * 15 + i + 1,
                text: '讨论',
                pid: 1,
                timestamp: p * 15 + i,
            })),
        );
        await compare(
            `跨页定位的评论合并 · ${count} 页`,
            () => oldComments(start, pages),
            () => mergeCommentPages(start, pages),
        );
    }
}

if (typeof window === 'undefined') void runBenchmarks();
