import { memo } from 'react';
import { scoreTone, scoreToneStyle } from '../../lib/scoreColors';
import type { ScoreCourse } from '../../lib/scores';

export const ScoreCourseRow = memo(function ScoreCourseRow({ course }: { course: ScoreCourse }) {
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
            <div className="score-course-result">
                <strong>{course.score || '—'}</strong>
                {course.gradePoint && <span>GPA {course.gradePoint}</span>}
            </div>
        </li>
    );
});
