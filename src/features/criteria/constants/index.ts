import type { CriterionCategory, CriterionType } from '../../../core/types/domain';

export const CRITERION_CATEGORIES: CriterionCategory[] = [
  'Ý thức học tập',
  'Tác phong – Nề nếp',
  'Lao động – Trực nhật',
  'Tham gia các hoạt động tập thể',
];

export const CRITERION_TYPE_LABELS: Record<CriterionType, string> = {
  bonus: 'Điểm cộng',
  deduction: 'Điểm trừ',
};

export const CRITERION_TYPE_FILTER_TABS: Array<{ value: CriterionType | 'all'; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'bonus', label: 'Điểm cộng' },
  { value: 'deduction', label: 'Điểm trừ' },
];
