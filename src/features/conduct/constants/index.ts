import type { AttendanceStatus, GroupNumber, LogApprovalStatus } from '../../../core/types/domain';

export const ATTENDANCE_STATUS_OPTIONS: AttendanceStatus[] = [
  'present',
  'late',
  'excused',
  'unexcused',
];

export const ATTENDANCE_STATUS_META: Record<
  AttendanceStatus,
  { label: string; shortLabel: string; color: string; bg: string }
> = {
  present: {
    label: 'Có mặt',
    shortLabel: 'Có mặt',
    color: '#15803D',
    bg: '#F0FDF4',
  },
  late: {
    label: 'Đi muộn',
    shortLabel: 'Đi muộn',
    color: '#B45309',
    bg: '#FFFBEB',
  },
  excused: {
    label: 'Nghỉ có phép',
    shortLabel: 'Có phép',
    color: '#1D4ED8',
    bg: '#EFF6FF',
  },
  unexcused: {
    label: 'Nghỉ không phép',
    shortLabel: 'Không phép',
    color: '#B91C1C',
    bg: '#FEF2F2',
  },
};

export const APPROVAL_STATUS_META: Record<LogApprovalStatus, { label: string; color: string }> = {
  pending: { label: 'Đã áp dụng', color: '#15803D' },
  approved: { label: 'Đã áp dụng', color: '#15803D' },
  rejected: { label: 'Từ chối', color: '#B91C1C' },
};

export const CONDUCT_GROUPS: GroupNumber[] = [1, 2, 3];
