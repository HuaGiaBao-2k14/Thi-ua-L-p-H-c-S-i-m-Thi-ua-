import type { UserRole } from '../types/domain';

export const DRAWER_WIDTH = 264;

export const ROLE_LABELS: Record<UserRole, string> = {
  teacher: 'Giáo viên chủ nhiệm',
  monitor: 'Ban cán sự lớp',
  student: 'Học sinh',
};
