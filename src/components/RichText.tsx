import type { CSSProperties, ReactNode } from 'react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { observeTextHeight } from '../lib/observeTextHeight';
import { displayText } from '../normalize';
import { DropdownCaret } from './DropdownCaret';

const NO_HIGHLIGHTS: readonly string[] = [];
const highlighters = new WeakMap<readonly string[], (text: string) => ReactNode>();
const identityHighlighter = (text: string) => text;
const linkOrPid = /(https?:\/\/[^\s]+|#?\d{5,})/;

function highlighterFor(terms: readonly string[]) {
    if (!terms.length) return identityHighlighter;
    const cached = highlighters.get(terms);
    if (cached) return cached;
    const usefulTerms = [...new Set(terms.map((term) => term.trim()).filter(Boolean))].sort(
        (left, right) => right.length - left.length,
    );
    if (!usefulTerms.length) return identityHighlighter;
    const alternatives = usefulTerms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const pattern = new RegExp(`(${alternatives.join('|')})`, 'iu');
    const folded = new Set(usefulTerms.map((term) => term.toLocaleLowerCase()));
    const highlight = (text: string) => {
        if (!text) return text;
        // Locale folding can match a whole segment even when the Unicode regexp did not.
        return text.split(pattern).map((piece, index) =>
            piece && folded.has(piece.toLocaleLowerCase()) ? (
                <mark className="search-highlight" key={index}>
                    {piece}
                </mark>
            ) : (
                piece
            ),
        );
    };
    highlighters.set(terms, highlight);
    return highlight;
}

export function RichText({
    text,
    onPid,
    highlightTerms = NO_HIGHLIGHTS,
}: {
    text: unknown;
    onPid?: (pid: number) => void;
    highlightTerms?: readonly string[];
}) {
    const raw = displayText(text);
    return useMemo(() => {
        const highlight = highlighterFor(highlightTerms);
        if (!linkOrPid.test(raw)) return highlight(raw);
        return raw.split(linkOrPid).map((piece, index) => {
            const content = highlight(piece);
            if (index % 2 === 0) return content;
            if (piece.startsWith('http')) {
                return (
                    <a
                        key={index}
                        className="inline-url"
                        href={piece}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(event) => event.stopPropagation()}
                    >
                        {content}
                    </a>
                );
            }
            if (onPid) {
                const pid = Number(piece.replace(/^#/, ''));
                return (
                    <button
                        type="button"
                        className="inline-pid hole-id"
                        key={index}
                        onClick={(event) => {
                            event.stopPropagation();
                            onPid(pid);
                        }}
                    >
                        {content}
                    </button>
                );
            }
            return piece.startsWith('#') ? (
                <strong className="hole-id" key={index}>
                    {content}
                </strong>
            ) : (
                content
            );
        });
    }, [raw, highlightTerms, onPid]);
}

export function ExpandableRichText({
    text,
    onPid,
    highlightTerms = NO_HIGHLIGHTS,
    className,
    collapsedLines,
    expandLabel = '展开全文',
    prefix,
}: {
    text: unknown;
    onPid?: (pid: number) => void;
    highlightTerms?: readonly string[];
    className: string;
    collapsedLines: number;
    expandLabel?: string;
    prefix?: ReactNode;
}) {
    const [expanded, setExpanded] = useState(false);
    const [overflowing, setOverflowing] = useState(false);
    const contentRef = useRef<HTMLDivElement>(null);
    const safeText = displayText(text);

    useLayoutEffect(() => {
        setExpanded(false);
        const content = contentRef.current;
        if (!content) return;
        return observeTextHeight(content, (height, lineHeight) => {
            content.parentElement?.style.setProperty('--full-text-height', `${height}px`);
            setOverflowing(Number.isFinite(lineHeight) && height > lineHeight * collapsedLines + 1);
        });
    }, [collapsedLines, safeText]);

    return (
        <div
            className={`expandable-rich-text ${overflowing ? 'has-overflow' : ''} ${expanded ? 'expanded' : ''}`}
        >
            <div
                className={`${className} expandable-rich-text-content`}
                style={{ '--collapsed-lines': collapsedLines } as CSSProperties}
            >
                <div ref={contentRef}>
                    {prefix}
                    <RichText text={safeText} onPid={onPid} highlightTerms={highlightTerms} />
                </div>
            </div>
            {overflowing && (
                <button
                    type="button"
                    className="expand-text-button"
                    aria-expanded={expanded}
                    onClick={(event) => {
                        event.stopPropagation();
                        setExpanded((current) => !current);
                    }}
                >
                    {expanded ? '收起' : expandLabel}
                    <DropdownCaret />
                </button>
            )}
        </div>
    );
}
