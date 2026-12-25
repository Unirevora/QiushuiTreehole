import { useState } from 'react';
import { SegmentedControl } from '../../components/SegmentedControl';
import { ToggleSwitch } from '../../components/ToggleSwitch';
import { SettingsDialog } from './SettingsDialog';
import { defaultBrowsing, type useBrowsingPreferences } from './useBrowsingPreferences';

const layouts = [
    { value: 'tiles', label: '平铺' },
    { value: 'album', label: '相册' },
] as const;

const threadOptions = [
    ['highlightOwner', '洞主回复高亮'],
    ['showNicknames', '个性昵称'],
    ['showActions', '回复与举报按钮'],
] as const;

export function BrowsingDialog({
    preferences,
    commentViewMode,
    close,
    save,
}: ReturnType<typeof useBrowsingPreferences> & { close: () => void }) {
    const [draft, setDraft] = useState(preferences);
    const [inline, setInline] = useState(commentViewMode === 'inline');
    return (
        <SettingsDialog
            title="浏览与交互"
            titleId="browsing-title"
            closeLabel="关闭浏览与交互"
            onClose={close}
            saveActions={{
                onReset: () => {
                    setDraft(defaultBrowsing);
                    setInline(false);
                },
                onSave: () => save(draft, inline ? 'inline' : 'modal'),
            }}
        >
            <div className="preference-stack">
                <fieldset className="preference-fieldset">
                    <legend>首页图片样式</legend>
                    <SegmentedControl className="segmented-equal">
                        {layouts.map(({ value, label }) => (
                            <label key={value}>
                                <input
                                    className="visually-hidden"
                                    type="radio"
                                    name="image-layout"
                                    checked={draft.imageLayout === value}
                                    onChange={() => setDraft({ ...draft, imageLayout: value })}
                                />
                                <span className="segmented-option">{label}</span>
                            </label>
                        ))}
                    </SegmentedControl>
                </fieldset>
                <fieldset className="preference-fieldset">
                    <legend>首页信息流</legend>
                    <div className="preference-switch-list">
                        <ToggleSwitch checked={inline} onChange={setInline}>
                            <span>
                                在树洞下展开评论<small>关闭后，评论在悬浮窗口中打开</small>
                            </span>
                        </ToggleSwitch>
                        <ToggleSwitch
                            checked={draft.showBackToTop}
                            onChange={(showBackToTop) => setDraft({ ...draft, showBackToTop })}
                        >
                            显示「回到顶部」按钮
                        </ToggleSwitch>
                        <ToggleSwitch
                            checked={draft.showTags}
                            onChange={(showTags) => setDraft({ ...draft, showTags })}
                        >
                            显示树洞标签
                        </ToggleSwitch>
                    </div>
                </fieldset>
                <fieldset className="preference-fieldset">
                    <legend>树洞内</legend>
                    <div className="preference-switch-list">
                        {threadOptions.map(([key, label]) => (
                            <ToggleSwitch
                                key={key}
                                checked={draft.thread[key]}
                                onChange={(checked) =>
                                    setDraft({ ...draft, thread: { ...draft.thread, [key]: checked } })
                                }
                            >
                                {label}
                            </ToggleSwitch>
                        ))}
                    </div>
                </fieldset>
            </div>
        </SettingsDialog>
    );
}
