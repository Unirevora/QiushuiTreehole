import { DownRegular } from '@mingcute/react/core-regular';
import { memo, useId } from 'react';
import { scoreTone, scoreToneStyle } from '../../lib/scoreColors';
import type { ScoreSemester } from '../../lib/scores';
import { ScoreCourseRow } from './ScoreCourseRow';
import { ICON_SIZE } from '../../components/iconSizes';

export const ScoreSemesterSection = memo(function ScoreSemesterSection({
    semester,
    collapsed,
    hideScores,
    onToggle,
}: {
    semester: ScoreSemester;
    collapsed: boolean;
    hideScores: boolean;
    onToggle: (key: string) => void;
}) {
    const listId = useId();
    const tone = scoreTone(semester.gpaValue);
    return (
        <section className="score-semester">
            <header data-colored={tone ? '' : undefined} style={scoreToneStyle(tone)}>
                <h3>{semester.title}</h3>
                <div className="score-semester-stats">
                    {semester.credits && <span>{semester.credits} 学分</span>}
                    {semester.gpa && (
                        <span className="score-semester-gpa" data-hidden={hideScores ? '' : undefined}>
                            GPA {semester.gpa}
                        </span>
                    )}
                    <button
                        type="button"
                        className="score-semester-toggle"
                        aria-expanded={!collapsed}
                        aria-controls={listId}
                        aria-label={collapsed ? '展开学期' : '折叠学期'}
                        onClick={() => onToggle(semester.key)}
                    >
                        <DownRegular size={ICON_SIZE.compact} />
                    </button>
                </div>
            </header>
            <div className="score-semester-body" data-collapsed={collapsed ? '' : undefined}>
                <ul className="score-course-list" id={listId}>
                    {semester.courses.map((course) => (
                        <ScoreCourseRow key={course.id} course={course} hideScores={hideScores} />
                    ))}
                </ul>
            </div>
        </section>
    );
});
