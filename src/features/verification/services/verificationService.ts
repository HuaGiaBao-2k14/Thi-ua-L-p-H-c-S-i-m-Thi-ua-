import type { AttendanceRecord, ScoreLog, StudentRecord } from '../../../core/types/domain';
import type { VerificationCounts, VerificationStatusFilter } from '../types';

export function countVerificationStatuses(
  logs: ScoreLog[],
  weekId: string,
): VerificationCounts {
  const weekLogs = logs.filter((l) => l.weekId === weekId);
  return {
    all: weekLogs.length,
    pending: weekLogs.filter((l) => l.status === 'pending').length,
    approved: weekLogs.filter((l) => l.status === 'approved').length,
    rejected: weekLogs.filter((l) => l.status === 'rejected').length,
  };
}

export function filterVerificationLogs(
  logs: ScoreLog[],
  students: StudentRecord[],
  weekId: string,
  statusFilter: VerificationStatusFilter,
  search: string,
): ScoreLog[] {
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const query = search.trim().toLowerCase();

  return logs
    .filter((log) => {
      if (log.weekId !== weekId) return false;
      if (statusFilter !== 'all' && log.status !== statusFilter) return false;
      if (!query) return true;
      const student = studentMap.get(log.studentId);
      return (
        (student?.fullName.toLowerCase().includes(query) ?? false) ||
        (student?.studentCode.toLowerCase().includes(query) ?? false) ||
        log.criterionNameSnapshot.toLowerCase().includes(query) ||
        log.recordedByName.toLowerCase().includes(query) ||
        log.note.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      // Pending logs always float to top for faster teacher review
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (a.status !== 'pending' && b.status === 'pending') return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
}

export function summarizeWeekAttendanceAlerts(
  attendance: AttendanceRecord[],
  weekId: string,
): AttendanceRecord[] {
  return attendance
    .filter((rec) => rec.weekId === weekId && rec.status !== 'present')
    .sort((a, b) => b.date.localeCompare(a.date));
}
