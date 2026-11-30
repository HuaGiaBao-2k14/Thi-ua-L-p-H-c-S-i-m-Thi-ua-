import type { AttendanceRecord, ScoreLog, StudentRecord } from '../../core/types/domain';

export interface PersonalStandingSummary {
  student: StudentRecord;
  baseScore: number;
  approvedBonus: number;
  approvedDeduction: number;
  totalScore: number;
  classRank: number;
  totalClassStudents: number;
  groupRank: number;
  totalGroupStudents: number;
  pendingCount: number;
  gradeLabel: string;
  attendanceRate: number;
  logs: ScoreLog[];
  attendanceHistory: AttendanceRecord[];
}
