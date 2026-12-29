import type { BlockingFilter } from '../../lib/blockingWords';
import { QuoteHeader, QuoteText } from './QuoteContent';
import { BlockedContentBanner } from './BlockedContentBanner';
import { useEffect, useState } from 'react';
import { holeCache } from '../../api';
import { MediaImages, PostImage } from '../../components/MediaImages';
import type { Hole } from '../../types';

export function QuotedHole({
    pid,
    initialHole,
    onOpen,
    highlightTerms,
    blocking,
    onCopyPid,
}: {
    pid: number;
    initialHole?: Hole;
    onOpen: (pid: number) => void;
    highlightTerms?: readonly string[];
    blocking: BlockingFilter;
    onCopyPid: (pid: number) => void;
}) {
    const [hole, setHole] = useState<Hole | undefined>(
        () => holeCache.read(pid) ?? (initialHole?.pid === pid ? initialHole : undefined),
    );
    const [showBlockedContent, setShowBlockedContent] = useState(false);
    const blockedWord = hole && blocking.match(hole);

    useEffect(() => {
        // A local edit may be newer than the snapshot embedded in the quoting post.
        const cached = holeCache.read(pid);
        if (cached) {
            setHole(cached);
            return;
        }
        if (initialHole?.pid === pid) {
            holeCache.write(initialHole);
            setHole(initialHole);
            return;
        }
        const controller = new AbortController();
        setHole(undefined);
        holeCache
            .load(pid, controller.signal)
            .then((result) => {
                if (!controller.signal.aborted) setHole(result);
            })
            .catch(() => undefined);
        return () => controller.abort();
    }, [initialHole, pid]);

    useEffect(() => setShowBlockedContent(false), [blockedWord, pid]);

    if (!hole || blocking.hides(hole)) return null;
    const isBounty = Number(hole.kind) === 1;
    return (
        <aside
            className={`quoted-hole ${isBounty ? 'is-bounty' : ''}`}
            aria-label={`打开引用树洞 ${hole.pid}`}
            role="button"
            tabIndex={0}
            onClick={(event) => {
                event.stopPropagation();
                onOpen(hole.pid);
            }}
            onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                event.stopPropagation();
                onOpen(hole.pid);
            }}
        >
            <QuoteHeader hole={hole} pid={hole.pid} onCopyPid={onCopyPid} />
            {blockedWord && !showBlockedContent ? (
                <BlockedContentBanner
                    word={blockedWord}
                    quoted
                    onReveal={() => setShowBlockedContent(true)}
                />
            ) : (
                <>
                    <QuoteText text={hole.text} onPid={onOpen} highlightTerms={highlightTerms} />
                    {hole.type === 'image' &&
                        (hole.media_ids ? (
                            <MediaImages mediaIds={hole.media_ids} variant="post" />
                        ) : (
                            <PostImage pid={hole.pid} />
                        ))}
                </>
            )}
        </aside>
    );
}
