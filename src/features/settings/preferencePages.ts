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
    { id: 'browsing', title: '浏览与交互', icon: LayoutGridRegular },
    { id: 'blocking', title: '屏蔽词', icon: ShieldRegular },
    { id: 'theme', title: '外观与配色', icon: PaletteRegular },
    { id: 'background', title: '背景与动效', icon: PicRegular },
    { id: 'typography', title: '阅读排版', icon: TextRegular },
    { id: 'about', title: '关于', icon: InformationRegular },
] as const;

export type PreferencePage = (typeof preferencePages)[number]['id'];

export const PreferenceNavigation = createContext<{
    page: PreferencePage;
    navigate: (page: PreferencePage) => void;
    previousHeight: RefObject<number | undefined>;
} | null>(null);
