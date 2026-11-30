import type { AttendanceStatus, GroupNumber } from '../../core/types/domain';

export interface AttendanceDraftRow {
  studentId: string;
  studentCode: string;
  fullName: string;
  group: GroupNumber;
  status: AttendanceStatus;
  note: string;
}

export interface DailyAttendanceSummary {
  present: number;
  late: number;
  excused: number;
  unexcused: number;
  total: number;
}
