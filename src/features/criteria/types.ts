import type { CriterionCategory, CriterionType } from '../../core/types/domain';

export interface CriterionFormValues {
  id?: string;
  name: string;
  type: CriterionType;
  category: CriterionCategory;
  points: number;
  description: string;
  isActive: boolean;
}

export interface CriteriaFilterState {
  type: CriterionType | 'all';
  category: CriterionCategory | 'all';
  search: string;
}
