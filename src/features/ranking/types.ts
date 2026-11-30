import type { GroupNumber, MonitorTitle } from '../../core/types/domain';

export type ConductGradeLabel = 'Xuất sắc' | 'Tốt' | 'Khá' | 'Cần cố gắng';

export interface StudentWeeklyRankingRow {
  rank: number;
  studentId: string;
  studentCode: string;
  fullName: string;
  group: GroupNumber;
  monitorTitle: MonitorTitle;
  baseScore: number;
  bonusPoints: number;
  deductionPoints: number;
  totalScore: number;
  pendingCount: number;
  attendanceDays: number;
  presentDays: number;
  lateDays: number;
  absentDays: number;
  gradeLabel: ConductGradeLabel;
}

export interface GroupWeeklyRankingRow {
  rank: number;
  group: GroupNumber;
  memberCount: number;
  averageScore: number;
  totalBonus: number;
  totalDeduction: number;
  attendanceRate: number;
}

export interface WeeklyClassStats {
  averageScore: number;
  topStudentName: string;
  topStudentScore: number;
  topGroup: GroupNumber | null;
  totalBonusPoints: number;
  totalDeductionPoints: number;
  pendingLogsCount: number;
}
