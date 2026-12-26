// Only served during development. The same document stays mounted across all breakpoints.
const preview = document.querySelector('iframe')!;
const stage = document.querySelector('main')!;
const layoutStatus = document.querySelector('output')!;
const sizes = [...document.querySelectorAll<HTMLButtonElement>('button[data-size]')];
let active = sizes[0];

function resize() {
    const [width, height] = active.dataset.size!.split(',').map(Number);
    const scale = Math.min(1, stage.clientWidth / width, (innerHeight - stage.offsetTop) / height);
    preview.width = String(width);
    preview.height = String(height);
    preview.style.transform = `scale(${scale})`;
    stage.style.height = `${height * scale}px`;
    for (const button of sizes) button.setAttribute('aria-pressed', String(button === active));
    requestAnimationFrame(checkLayout);
}

// Measure the actual cascade in the preview, including narrow-screen overrides.
function checkPreferenceLayout(dialog: HTMLElement) {
    const rules = [
        ['.preference-fieldset legend, .preference-label', 16.5],
        ['.preference-choice > span, .preference-slider > label, .toggle-switch, .theme-recent > span', 14],
        [
            '.segmented-option, .slider-value input, .slider-value > span, .preference-switch-list small, .preference-help',
            12,
        ],
        ['footer button', 13],
    ] as const;
    let count = 0;
    for (const [selector, expected] of rules) {
        for (const item of dialog.querySelectorAll<HTMLElement>(selector)) {
            if (!item.offsetWidth || item.closest('[inert]')) continue;
            const actual = getComputedStyle(item).fontSize;
            if (parseFloat(actual) !== expected)
                return `字号异常 · ${item.className || item.tagName} ${actual} / ${expected}px`;
            count++;
        }
    }
    const content = dialog.querySelector<HTMLElement>('.settings-content')!;
    if (content.scrollWidth > content.clientWidth + 1) return '偏好内容横向溢出';
    return `${dialog.querySelector('h2')?.textContent} · ${count} 项字号通过`;
}

function checkLayout() {
    const doc = preview.contentDocument;
    if (!doc) return;
    const dialog = doc.querySelector<HTMLElement>('.preferences-dialog[data-editable][open]');
    if (dialog) {
        layoutStatus.textContent = checkPreferenceLayout(dialog);
        return;
    }
    if (!doc.querySelector('.feed .hole-row')) return;
    const root = doc.documentElement;
    const columns = ['.left-rail', '.main-column', '.right-rail'].filter(
        (selector) => doc.querySelector<HTMLElement>(selector)?.offsetWidth,
    ).length;
    const width = root.clientWidth;
    const expected = width > 1060 ? 3 : width > 760 ? 2 : 1;
    const fits = width === Number(preview.width) && root.scrollWidth <= width && columns === expected;
    layoutStatus.textContent = `${width} × ${root.clientHeight} · ${columns} 栏 · ${fits ? '首屏布局通过' : '请检查宽度与分栏'}`;
}

for (const button of sizes)
    button.onclick = () => {
        active = button;
        resize();
    };
addEventListener('resize', resize);
resize();
const timeout = window.setTimeout(() => {
    clearInterval(waitForFeed);
    layoutStatus.textContent = '未能在 10 秒内加载演示帖子';
}, 10000);
const waitForFeed = window.setInterval(() => {
    const doc = preview.contentDocument;
    if (!doc?.querySelector('.feed .hole-row')) return;
    clearInterval(waitForFeed);
    clearTimeout(timeout);
    let frame = 0;
    const changes = new MutationObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(checkLayout);
    });
    changes.observe(doc.body, { childList: true, subtree: true, attributeFilter: ['open', 'inert'] });
    checkLayout();
}, 100);

const benchmark = document.querySelector<HTMLButtonElement>('#benchmark')!;
const report = document.querySelector('pre')!;
benchmark.onclick = async () => {
    if (!report.hidden) {
        report.hidden = true;
        benchmark.textContent = '运行性能基准';
        resize();
        return;
    }
    benchmark.disabled = true;
    report.hidden = false;
    report.textContent = '正在测量本地计算，请保持页面在前台…';
    try {
        const { runBenchmarks } = await import('./benchmark');
        const lines: string[] = [];
        runBenchmarks((line) => lines.push(line));
        report.textContent = lines.join('\n');
    } catch (error) {
        report.textContent = String(error);
    } finally {
        benchmark.disabled = false;
        benchmark.textContent = '收起结果';
        resize();
    }
};
