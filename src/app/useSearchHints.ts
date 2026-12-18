import { useEffect, type RefObject } from 'react';

const searchHints = [
    '今天想搜点什么？',
    '搜搜燕园新鲜事',
    '夜宵吃什么好？',
    '谁在约球呀？',
    '搜搜选课心得',
    '哪里适合自习？',
    '输入 #洞号直达',
    '周末去哪儿玩？',
];

const shortHints = [
    '搜点啥？',
    '燕园新事',
    '吃点啥？',
    '约球吗？',
    '选课攻略',
    '去哪学？',
    '搜洞号',
    '去哪玩？',
];

export function useSearchHints(searchRef: RefObject<HTMLInputElement | null>) {
    useEffect(() => {
        const input = searchRef.current;
        if (!input) return;
        const narrow = matchMedia('(max-width: 380px)');
        let timer: number | undefined;
        const shuffle = () => {
            if (input.value || input === document.activeElement) return;
            const hints = narrow.matches ? shortHints : searchHints;
            const current = hints.indexOf(input.placeholder);
            const pick = Math.floor(Math.random() * (hints.length - Number(current >= 0)));
            input.placeholder = hints[current >= 0 && pick >= current ? pick + 1 : pick];
        };
        const syncRotation = () => {
            window.clearInterval(timer);
            if (document.hidden || document.activeElement === input) return;
            shuffle();
            timer = window.setInterval(shuffle, 15000);
        };
        syncRotation();
        document.addEventListener('visibilitychange', syncRotation);
        narrow.addEventListener('change', syncRotation);
        input.addEventListener('focus', syncRotation);
        input.addEventListener('blur', syncRotation);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', syncRotation);
            narrow.removeEventListener('change', syncRotation);
            input.removeEventListener('focus', syncRotation);
            input.removeEventListener('blur', syncRotation);
        };
    }, [searchRef]);
}
