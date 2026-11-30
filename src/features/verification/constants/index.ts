import type { LogApprovalStatus } from '../../../core/types/domain';

export const VERIFICATION_STATUS_LABELS: Record<
  LogApprovalStatus,
  { label: string; color: string }
> = {
  pending: { label: 'Chờ xác nhận', color: '#B45309' },
  approved: { label: 'Đã xác nhận', color: '#15803D' },
  rejected: { label: 'Từ chối', color: '#B91C1C' },
};

export const ATTENDANCE_ALERT_LABELS: Record<string, { label: string; color: string }> = {
  late: { label: 'Đi muộn', color: '#B45309' },
  excused: { label: 'Nghỉ có phép', color: '#1D4ED8' },
  unexcused: { label: 'Nghỉ không phép', color: '#B91C1C' },
};
