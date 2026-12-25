import { HashtagRegular, Settings3Regular } from '../components/icons';
import { preferencePages, type PreferencePage } from '../features/settings/preferencePages';
import { memo } from 'react';
import { SideBookmarkMenu } from '../features/bookmarks/BookmarkDialogs';
import { SideTagMenu } from '../features/tags/TagMenus';
import { themeColorPresets } from '../lib/themeColor';
import type { BookmarkGroup, FeedMode, TagNode } from '../types';
import { ICON_SIZE } from '../components/iconSizes';
import type { BrowsingPreferences } from '../features/settings/useBrowsingPreferences';

export interface SideToolsProps {
    onOpenPreference: (page: PreferencePage) => void;
    tagMenuPlacement: 'left' | 'right';
    mode: FeedMode;
    bookmarkGroups: BookmarkGroup[];
    selectedBookmark?: number;
    bookmarkBusy: boolean;
    tags: TagNode[];
    selectedLabel?: number;
    blockingWordsCount: number;
    imageLayout: BrowsingPreferences['imageLayout'];
    backgroundLabel: string;
    themeColor: string | null;
    readingSize: number;
    updateAvailable: boolean;
    onSwitchBookmarks: (id?: number) => void;
    onCreateBookmark: (name: string) => Promise<boolean>;
    onRequestDeleteBookmark: (group: BookmarkGroup, fallbackFocus: HTMLButtonElement | null) => void;
    onSelectTag: (value?: number) => void;
}

export const SideTools = memo(function SideTools({
    onOpenPreference,
    tagMenuPlacement,
    mode,
    bookmarkGroups,
    selectedBookmark,
    bookmarkBusy,
    tags,
    selectedLabel,
    blockingWordsCount,
    imageLayout,
    backgroundLabel,
    themeColor,
    readingSize,
    updateAvailable,
    onSwitchBookmarks,
    onCreateBookmark,
    onRequestDeleteBookmark,
    onSelectTag,
}: SideToolsProps) {
    const summaries = {
        blocking: blockingWordsCount ? `设置了 ${blockingWordsCount} 个` : '未设置',
        browsing: imageLayout === 'album' ? '相册' : '平铺',
        background: backgroundLabel,
        theme:
            themeColorPresets.find((preset) => preset.color === (themeColor ?? themeColorPresets[0].color))
                ?.name ?? '自定义',
        typography: `${readingSize} px`,
        about: (
            <>
                v{__APP_VERSION__}
                {updateAvailable && (
                    <span className="side-update-badge" role="img" aria-label="有新版本可用">
                        新
                    </span>
                )}
            </>
        ),
    };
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
                    {preferencePages.map(({ id, title, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            className="side-settings-button"
                            aria-haspopup="dialog"
                            onClick={() => onOpenPreference(id)}
                        >
                            <span>
                                <Icon size={ICON_SIZE.action} />
                                {title}
                            </span>
                            <small className={id === 'about' ? 'side-version' : undefined}>
                                {summaries[id]}
                            </small>
                        </button>
                    ))}
                </div>
            </section>
        </>
    );
});
