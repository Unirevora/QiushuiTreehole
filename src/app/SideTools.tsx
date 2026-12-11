import {
    HashtagRegular,
    InformationRegular,
    PaletteRegular,
    PicRegular,
    Settings3Regular,
    TextRegular,
    ShieldRegular,
} from '@mingcute/react/core-regular';
import { memo } from 'react';
import { SideBookmarkMenu } from '../features/bookmarks/BookmarkDialogs';
import { SideTagMenu } from '../features/tags/TagMenus';
import { themeColorPresets } from '../lib/themeColor';
import type { BookmarkGroup, FeedMode, TagNode } from '../types';
import { ICON_SIZE } from '../components/iconSizes';

export interface SideToolsProps {
    tagMenuPlacement: 'left' | 'right';
    mode: FeedMode;
    bookmarkGroups: BookmarkGroup[];
    selectedBookmark?: number;
    bookmarkBusy: boolean;
    tags: TagNode[];
    selectedLabel?: number;
    blockingWordsCount: number;
    hasBackground: boolean;
    themeColor: string | null;
    readingSize: number;
    updateAvailable: boolean;
    onSwitchBookmarks: (id?: number) => void;
    onCreateBookmark: (name: string) => Promise<boolean>;
    onRequestDeleteBookmark: (group: BookmarkGroup, fallbackFocus: HTMLButtonElement | null) => void;
    onSelectTag: (value?: number) => void;
    onOpenBlockingWords: () => void;
    onOpenBackground: () => void;
    onOpenThemeColor: () => void;
    onOpenTypography: () => void;
    onOpenAbout: () => void;
}

export const SideTools = memo(function SideTools({
    tagMenuPlacement,
    mode,
    bookmarkGroups,
    selectedBookmark,
    bookmarkBusy,
    tags,
    selectedLabel,
    blockingWordsCount,
    hasBackground,
    themeColor,
    readingSize,
    updateAvailable,
    onSwitchBookmarks,
    onCreateBookmark,
    onRequestDeleteBookmark,
    onSelectTag,
    onOpenBlockingWords,
    onOpenBackground,
    onOpenThemeColor,
    onOpenTypography,
    onOpenAbout,
}: SideToolsProps) {
    return (
        <>
            <section className="side-bookmarks-section">
                <SideBookmarkMenu
                    groups={bookmarkGroups}
                    active={mode === 'bookmarks'}
                    selectedId={selectedBookmark}
                    onSelect={onSwitchBookmarks}
                    onCreate={onCreateBookmark}
                    onRequestDelete={onRequestDeleteBookmark}
                    busy={bookmarkBusy}
                />
            </section>
            <section className="side-tags-section">
                <div className="side-heading">
                    <span>标签</span>
                    <HashtagRegular size={ICON_SIZE.heading} />
                </div>
                <SideTagMenu
                    tags={tags}
                    value={selectedLabel}
                    placement={tagMenuPlacement}
                    onChange={onSelectTag}
                />
            </section>
            <section className="side-settings-section">
                <div className="side-heading">
                    <span>偏好</span>
                    <Settings3Regular size={ICON_SIZE.heading} />
                </div>
                <div className="side-options">
                    <button
                        type="button"
                        className="side-settings-button"
                        aria-haspopup="dialog"
                        onClick={onOpenBlockingWords}
                    >
                        <span>
                            <ShieldRegular size={ICON_SIZE.action} />
                            屏蔽词
                        </span>
                        <small>{blockingWordsCount ? `设置了 ${blockingWordsCount} 个` : '未设置'}</small>
                    </button>
                    <button
                        type="button"
                        className="side-settings-button"
                        aria-haspopup="dialog"
                        onClick={onOpenBackground}
                    >
                        <span>
                            <PicRegular size={ICON_SIZE.action} />
                            自定义背景
                        </span>
                        <small>{hasBackground ? '已设置' : '默认'}</small>
                    </button>
                    <button
                        type="button"
                        className="side-settings-button"
                        aria-haspopup="dialog"
                        onClick={onOpenThemeColor}
                    >
                        <span>
                            <PaletteRegular size={ICON_SIZE.action} />
                            主题色
                        </span>
                        <small>
                            {themeColorPresets.find(
                                (preset) => preset.color === (themeColor ?? themeColorPresets[0].color),
                            )?.name ?? '自定义'}
                        </small>
                    </button>
                    <button
                        type="button"
                        className="side-settings-button"
                        aria-haspopup="dialog"
                        onClick={onOpenTypography}
                    >
                        <span>
                            <TextRegular size={ICON_SIZE.action} />
                            字体与字号
                        </span>
                        <small>{readingSize} px</small>
                    </button>
                    <button
                        type="button"
                        className="side-settings-button"
                        aria-haspopup="dialog"
                        onClick={onOpenAbout}
                    >
                        <span>
                            <InformationRegular size={ICON_SIZE.action} />
                            关于
                        </span>
                        <small className="side-version">
                            v{__APP_VERSION__}
                            {updateAvailable && (
                                <span className="side-update-dot" role="img" aria-label="有新版本可用" />
                            )}
                        </small>
                    </button>
                </div>
            </section>
        </>
    );
});
