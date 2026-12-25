import { createContext, type RefObject } from 'react';
import {
    InformationRegular,
    LayoutGridRegular,
    PaletteRegular,
    PicRegular,
    ShieldRegular,
    TextRegular,
} from '../../components/icons';

export const preferencePages = [
    { id: 'blocking', title: '屏蔽词', icon: ShieldRegular },
    { id: 'browsing', title: '浏览与交互', icon: LayoutGridRegular },
    { id: 'background', title: '背景与动画', icon: PicRegular },
    { id: 'theme', title: '主题色', icon: PaletteRegular },
    { id: 'typography', title: '字体与字号', icon: TextRegular },
    { id: 'about', title: '关于', icon: InformationRegular },
] as const;

export type PreferencePage = (typeof preferencePages)[number]['id'];

export const PreferenceNavigation = createContext<{
    page: PreferencePage;
    navigate: (page: PreferencePage) => void;
    previousHeight: RefObject<number | undefined>;
} | null>(null);
