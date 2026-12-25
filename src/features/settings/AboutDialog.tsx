import { useRef, useState } from 'react';
import { useSheetHeight } from '../../lib/useSheetHeight';
import { SegmentedControl } from '../../components/SegmentedControl';
import { SettingsDialog } from './SettingsDialog';
import { AboutDetails } from './AboutDetails';
import { AboutIdentity } from './AboutIdentity';
import { AboutActions } from './AboutActions';

const topics = ['使用说明', '搜索语法'] as const;

export function AboutDialog({ onClose }: { onClose: () => void }) {
    const ref = useRef<HTMLDialogElement>(null);
    const [topic, setTopic] = useState<(typeof topics)[number]>('使用说明');
    useSheetHeight(ref, true, topic);

    return (
        <SettingsDialog
            dialogRef={ref}
            title="关于"
            titleId="about-title"
            closeLabel="关闭关于"
            onClose={onClose}
        >
            <div className="preference-stack">
                <AboutIdentity />
                <AboutActions />
                <section aria-label="使用帮助">
                    <SegmentedControl className="segmented-equal">
                        {topics.map((label) => (
                            <label key={label}>
                                <input
                                    type="radio"
                                    name="about-topic"
                                    className="visually-hidden"
                                    checked={topic === label}
                                    onChange={() => setTopic(label)}
                                />
                                <span className="segmented-option">{label}</span>
                            </label>
                        ))}
                    </SegmentedControl>
                    <AboutDetails key={topic} search={topic === '搜索语法'} />
                </section>
                <p className="about-credit">
                    基于 Treehole-Art <span aria-hidden="true">·</span> GNU GPL v3.0
                </p>
            </div>
        </SettingsDialog>
    );
}
