import { useCallback, useEffect, useRef } from 'react';
import { fetchComments } from '../../api';
import { writeClipboard } from '../../lib/clipboard';
import { commentSender, copyTime } from '../../lib/presentation';
import { displayText } from '../../normalize';
import type { Hole, TreeholeComment } from '../../types';
import { mergeCommentPages } from '../comments/commentPages';
import type { PostActions } from './postActions';

function formatPost(hole: Hole) {
    const content = displayText(hole.text) || (hole.type === 'image' ? '[图片]' : '');
    return `#${hole.pid} ${copyTime(hole.timestamp)} 关注数：${hole.likenum ?? 0} 回复数：${hole.reply ?? 0}\n${content}`;
}

function formatComment(comment: TreeholeComment) {
    const content = displayText(comment.text) || (comment.media_ids ? '[图片]' : '');
    return `#${comment.cid} ${copyTime(comment.timestamp)}\n[${commentSender(comment)}] ${content}`;
}

export function usePostClipboard(
    setToast: (message: string) => void,
): Pick<PostActions, 'copyHole' | 'copyPid'> {
    const pending = useRef<AbortController | null>(null);
    useEffect(() => () => pending.current?.abort(), []);

    const copy = useCallback(
        async (target: Hole | number, includeComments = false) => {
            // A slow thread copy must not replace a more recent copy of a post or PID.
            pending.current?.abort();
            const controller = new AbortController();
            pending.current = controller;
            const { signal } = controller;
            const copyingPid = typeof target === 'number';
            try {
                let output = copyingPid ? String(target) : formatPost(target);
                if (!copyingPid && includeComments && target.reply > 0) {
                    setToast('正在整理正文和评论...');
                    const pages: TreeholeComment[][] = [];
                    for (let page = 1, lastPage = 1; page <= lastPage; page++) {
                        const result = await fetchComments(target, page, 'asc', signal);
                        if (signal.aborted) return;
                        pages.push(result.items);
                        lastPage = result.lastPage;
                    }
                    const comments = mergeCommentPages([], pages);
                    if (comments.length) output += `\n${comments.map(formatComment).join('\n')}`;
                }
                await writeClipboard(output);
                if (!signal.aborted)
                    setToast(
                        copyingPid
                            ? `已复制洞号 #${target}`
                            : includeComments
                              ? '已复制正文和评论'
                              : '已复制正文',
                    );
            } catch (nextError) {
                if (signal.aborted) return;
                setToast(
                    copyingPid ? '复制洞号失败' : nextError instanceof Error ? nextError.message : '复制失败',
                );
            } finally {
                if (pending.current === controller) pending.current = null;
            }
        },
        [setToast],
    );

    return { copyHole: copy, copyPid: copy };
}
