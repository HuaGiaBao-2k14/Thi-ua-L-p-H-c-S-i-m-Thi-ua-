import type { AttendanceStatus, LogApprovalStatus } from '../../../core/types/domain';

export const PERSONAL_LOG_STATUS_LABELS: Record<
  LogApprovalStatus,
  { label: string; color: string }
> = {
  approved: { label: 'Đã áp dụng', color: '#15803D' },
  pending: { label: 'Đã áp dụng', color: '#15803D' },
  rejected: { label: 'Không áp dụng', color: '#B91C1C' },
};

export const PERSONAL_ATTENDANCE_LABELS: Record<
  AttendanceStatus,
  { label: string; color: string }
> = {
  present: { label: 'Có mặt đúng giờ', color: '#15803D' },
  late: { label: 'Đi muộn', color: '#B45309' },
  excused: { label: 'Nghỉ có phép', color: '#1D4ED8' },
  unexcused: { label: 'Nghỉ không phép', color: '#B91C1C' },
};
