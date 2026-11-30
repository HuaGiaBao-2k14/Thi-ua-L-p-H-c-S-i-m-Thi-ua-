import type {
  AttendanceRecord,
  GroupNumber,
  ScoreLog,
  StudentRecord,
} from '../../../core/types/domain';
import type { AttendanceDraftRow, DailyAttendanceSummary } from '../types';

export function buildAttendanceDraftRows(
  students: StudentRecord[],
  existingAttendance: AttendanceRecord[],
  date: string,
  groupFilter: GroupNumber | 'all',
): AttendanceDraftRow[] {
  const activeStudents = students
    .filter((s) => s.isActive && (groupFilter === 'all' || s.group === groupFilter))
    .sort((a, b) => a.group - b.group || a.studentCode.localeCompare(b.studentCode));

  const recordMap = new Map<string, AttendanceRecord>();
  for (const rec of existingAttendance) {
    if (rec.date === date) {
      recordMap.set(rec.studentId, rec);
    }
  }

  return activeStudents.map((student) => {
    const existing = recordMap.get(student.id);
    return {
      studentId: student.id,
      studentCode: student.studentCode,
      fullName: student.fullName,
      group: student.group,
      status: existing?.status ?? 'present',
      note: existing?.note ?? '',
    };
  });
}

export function summarizeAttendanceDraft(rows: AttendanceDraftRow[]): DailyAttendanceSummary {
  const summary: DailyAttendanceSummary = {
    present: 0,
    late: 0,
    excused: 0,
    unexcused: 0,
    total: rows.length,
  };
  for (const row of rows) {
    summary[row.status] += 1;
  }
  return summary;
}

export function getWeekLogs(logs: ScoreLog[], weekId: string): ScoreLog[] {
  return logs
    .filter((log) => log.weekId === weekId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
