import type { GroupNumber } from '../../../core/types/domain';
import type { ConductGradeLabel } from '../types';

export const RANKING_GROUPS: GroupNumber[] = [1, 2, 3];

export const GRADE_STYLE_MAP: Record<ConductGradeLabel, { color: string }> = {
  'Xuất sắc': { color: '#15803D' },
  Tốt: { color: '#1D4ED8' },
  Khá: { color: '#B45309' },
  'Cần cố gắng': { color: '#B91C1C' },
};
