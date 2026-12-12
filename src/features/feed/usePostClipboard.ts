import { useCallback } from 'react';
import { fetchComments } from '../../api';
import { writeClipboard } from '../../lib/clipboard';
import { commentSender, copyTime } from '../../lib/presentation';
import { displayText } from '../../normalize';
import type { Hole, TreeholeComment } from '../../types';

function formatComment(comment: TreeholeComment) {
    const content = displayText(comment.text) || (comment.media_ids ? '[图片]' : '');
    return `#${comment.cid} ${copyTime(comment.timestamp)}\n[${commentSender(comment)}] ${content}`;
}

export function usePostClipboard(setToast: (message: string) => void) {
    const copyHole = useCallback(
        async (hole: Hole, includeComments: boolean) => {
            try {
                let output = `#${hole.pid} ${copyTime(hole.timestamp)} 关注数：${hole.likenum ?? 0} 回复数：${hole.reply ?? 0}\n${displayText(hole.text) || (hole.type === 'image' ? '[图片]' : '')}`;
                if (includeComments && hole.reply > 0) {
                    setToast('正在整理正文和评论...');
                    const pages: string[] = [];
                    let nextPage = 1;
                    let finalPage = 1;
                    do {
                        const result = await fetchComments(hole, nextPage, 'asc');
                        if (result.items.length) pages.push(result.items.map(formatComment).join('\n'));
                        finalPage = result.lastPage;
                        nextPage += 1;
                    } while (nextPage <= finalPage);
                    output += `\n${pages.join('\n')}`;
                }
                await writeClipboard(output);
                setToast(includeComments ? '已复制正文和评论' : '已复制正文');
            } catch (nextError) {
                setToast(nextError instanceof Error ? nextError.message : '复制失败');
            }
        },
        [setToast],
    );

    const copyPid = useCallback(
        async (pid: number) => {
            try {
                await writeClipboard(String(pid));
                setToast(`已复制洞号 #${pid}`);
            } catch {
                setToast('复制洞号失败');
            }
        },
        [setToast],
    );

    return { copyHole, copyPid };
}
