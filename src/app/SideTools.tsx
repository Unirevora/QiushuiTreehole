import { HashtagRegular, Settings3Regular } from '../components/icons';
import { preferencePages, type PreferencePage } from '../features/settings/preferencePages';
import { memo, useContext } from 'react';
import { MobileLayout } from '../lib/useMediaQuery';
import { ThemeButton } from './TopBar';
import { SideBookmarkMenu } from '../features/bookmarks/BookmarkDialogs';
import { SideTagMenu } from '../features/tags/TagMenus';
import { themeColorPresets, type ThemeColors } from '../lib/themeColor';
import { readingFonts, type Typography } from '../lib/typography';
import type { BookmarkGroup, FeedMode, TagNode, CommentViewMode, ThemeMode } from '../types';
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
    filterSummary: string;
    commentViewMode: CommentViewMode;
    themeMode: ThemeMode;
    onCycleTheme: () => void;
    imageLayout: BrowsingPreferences['imageLayout'];
    backgroundLabel: string;
    themeColor: ThemeColors;
    typography: Typography;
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
    filterSummary,
    commentViewMode,
    themeMode,
    onCycleTheme,
    imageLayout,
    backgroundLabel,
    themeColor,
    typography,
    updateAvailable,
    onSwitchBookmarks,
    onCreateBookmark,
    onRequestDeleteBookmark,
    onSelectTag,
}: SideToolsProps) {
    const mobile = useContext(MobileLayout);
    const themeName = themeColor.separate
        ? '分色'
        : (themeColorPresets.find(
              (preset) => preset.color === (themeColor.light ?? themeColorPresets[0].color),
          )?.name ?? '自定义');
    const appearance = { system: '自动', dark: '深色', light: '浅色' }[themeMode];
    const layout = imageLayout === 'album' ? '相册' : '平铺';
    const summaries = {
        browsing: (
            <>
                {commentViewMode === 'inline' ? '行内' : '悬浮'}
                <span className="summary-extra"> · {layout}</span>
            </>
        ),
        blocking: filterSummary,
        theme: (
            <>
                {themeName}
                <span className="summary-extra"> · {appearance}</span>
            </>
        ),
        background: backgroundLabel,
        typography: (
            <>
                <span className="summary-extra">{readingFonts[typography.font]} · </span>
                {typography.size} px
            </>
        ),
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
                    {mobile ? (
                        <ThemeButton themeMode={themeMode} onCycleTheme={onCycleTheme} />
                    ) : (
                        <Settings3Regular size={ICON_SIZE.heading} />
                    )}
                </div>
                <div className="side-options">
                    {preferencePages.map(({ id, title, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            className="side-settings-button"
                            data-page={id}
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
