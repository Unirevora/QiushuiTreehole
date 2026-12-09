import { memo } from 'react';
import { scoreTone, scoreToneStyle } from '../../lib/scoreColors';
import type { ScoreCourse } from '../../lib/scores';

export const ScoreCourseRow = memo(function ScoreCourseRow({
    course,
    hideScores,
}: {
    course: ScoreCourse;
    hideScores: boolean;
}) {
    const hidden = hideScores && course.graded;
    const tone = scoreTone(course.gradePointValue, course.failing);
    return (
        <li className="score-course" data-colored={tone ? '' : undefined} style={scoreToneStyle(tone)}>
            <div className="score-course-main">
                <span className="score-course-name">{course.name}</span>
                <span className="score-course-meta">
                    {[
                        course.credit ? `${course.credit} 学分` : '',
                        course.category,
                        course.teacher,
                        course.department,
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                </span>
            </div>
            <div className="score-course-result" data-hidden={hidden ? '' : undefined}>
                <strong>{course.score || '—'}</strong>
                <span className="score-course-mask" aria-hidden="true">
                    •••
                </span>
                {course.gradePoint && <span className="score-course-gpa">GPA {course.gradePoint}</span>}
            </div>
        </li>
    );
});
