import type { ScoringCriterion } from '../../../core/types/domain';
import type { CriteriaFilterState, CriterionFormValues } from '../types';

export function filterCriteria(
  criteria: ScoringCriterion[],
  filter: CriteriaFilterState,
): ScoringCriterion[] {
  const query = filter.search.trim().toLowerCase();
  return criteria.filter((item) => {
    if (filter.type !== 'all' && item.type !== filter.type) return false;
    if (filter.category !== 'all' && item.category !== filter.category) return false;
    if (!query) return true;
    return (
      item.name.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query)
    );
  });
}

export function validateCriterionForm(values: CriterionFormValues): string | null {
  if (!values.name.trim()) return 'Vui lòng nhập tên tiêu chí.';
  if (!Number.isFinite(values.points) || values.points < 1 || values.points > 50) {
    return 'Mức điểm phải là số nguyên từ 1 đến 50.';
  }
  return null;
}

export function countCriteriaStats(criteria: ScoringCriterion[]) {
  const bonusCount = criteria.filter((c) => c.type === 'bonus').length;
  const deductionCount = criteria.filter((c) => c.type === 'deduction').length;
  const activeCount = criteria.filter((c) => c.isActive).length;
  return { total: criteria.length, bonusCount, deductionCount, activeCount };
}
