export async function writeClipboard(text: string) {
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
    const opener = document.activeElement;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    try {
        textarea.select();
        if (!document.execCommand?.('copy')) throw new Error('复制失败');
    } finally {
        textarea.remove();
        if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    }
}
