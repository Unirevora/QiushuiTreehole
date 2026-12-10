// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { normalizeScoreSheet } from '../../lib/scores';
import { ScoreSemesterSection } from './ScoreSemesterSection';

const sheet = normalizeScoreSheet({
    cjxx: [
        { kch: '1', kcmc: '高等数学', kclbmc: '必修', xnd: '2024', xq: '1', xf: '4', xqcj: '92' },
        { kch: '2', kcmc: '大学英语', kclbmc: '必修', xnd: '2024', xq: '1', xf: '2', xqcj: '合格' },
    ],
});
const semester = sheet.semesters[0];

describe('ScoreSemesterSection', () => {
    it('summarises credits and GPA in the header', () => {
        const { container } = render(
            <ScoreSemesterSection
                semester={semester}
                collapsed={false}
                hideScores={false}
                onToggle={vi.fn()}
            />,
        );

        expect(screen.getByRole('heading', { name: semester.title })).toBeTruthy();
        const stats = container.querySelector('.score-semester-stats');
        expect(stats?.textContent).toContain(`${semester.credits} 学分`);
        expect(stats?.textContent).toContain(`GPA ${semester.gpa}`);
    });

    it('asks the parent to collapse the semester', () => {
        const onToggle = vi.fn();
        render(
            <ScoreSemesterSection
                semester={semester}
                collapsed={false}
                hideScores={false}
                onToggle={onToggle}
            />,
        );

        const toggle = screen.getByRole('button', { name: '折叠学期' });
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        fireEvent.click(toggle);
        expect(onToggle).toHaveBeenCalledWith(semester.key);
    });

    it('marks the course list as collapsed', () => {
        const { container } = render(
            <ScoreSemesterSection semester={semester} collapsed hideScores={false} onToggle={vi.fn()} />,
        );

        expect(screen.getByRole('button', { name: '展开学期' })).toBeTruthy();
        expect(container.querySelector('.score-semester-body')?.hasAttribute('data-collapsed')).toBe(true);
    });

    it('masks graded results but keeps pass or fail visible', () => {
        const { container } = render(
            <ScoreSemesterSection semester={semester} collapsed={false} hideScores onToggle={vi.fn()} />,
        );

        const [math, english] = [...container.querySelectorAll('.score-course-result')];
        expect(math?.hasAttribute('data-hidden')).toBe(true);
        expect(english?.hasAttribute('data-hidden')).toBe(false);
        expect(container.querySelector('.score-semester-gpa')?.hasAttribute('data-hidden')).toBe(true);
    });
});
