import type { ClassroomDataset, GroupNumber } from '../../../core/types/domain';
import { exportRowsToCsv, getWeekLabel } from '../../../core/utils/dateWeek';
import { RANKING_GROUPS } from '../constants';
import type {
  ConductGradeLabel,
  GroupWeeklyRankingRow,
  StudentWeeklyRankingRow,
  WeeklyClassStats,
} from '../types';

export function resolveConductGrade(score: number): ConductGradeLabel {
  if (score >= 105) return 'Xuất sắc';
  if (score >= 95) return 'Tốt';
  if (score >= 85) return 'Khá';
  return 'Cần cố gắng';
}

export function calculateWeeklyRankings(
  dataset: ClassroomDataset,
  weekId: string,
  _includePending?: boolean,
): {
  studentRankings: StudentWeeklyRankingRow[];
  groupRankings: GroupWeeklyRankingRow[];
  classStats: WeeklyClassStats;
} {
  const baseScore = dataset.settings.baseWeeklyScore;
  const activeStudents = dataset.students.filter((s) => s.isActive);
  const weekLogs = dataset.scoreLogs.filter((l) => l.weekId === weekId);
  const weekAttendance = dataset.attendance.filter((a) => a.weekId === weekId);

  const rawRows = activeStudents.map((student) => {
    const studentLogs = weekLogs.filter((l) => l.studentId === student.id);
    const countedLogs = studentLogs.filter((l) => l.status !== 'rejected');
    const pendingCount = 0;

    const bonusPoints = countedLogs
      .filter((l) => l.type === 'bonus')
      .reduce((sum, l) => sum + l.points, 0);
    const deductionPoints = countedLogs
      .filter((l) => l.type === 'deduction')
      .reduce((sum, l) => sum + l.points, 0);
    const totalScore = baseScore + bonusPoints - deductionPoints;

    const studentAtt = weekAttendance.filter((a) => a.studentId === student.id);
    const presentDays = studentAtt.filter((a) => a.status === 'present').length;
    const lateDays = studentAtt.filter((a) => a.status === 'late').length;
    const absentDays = studentAtt.filter(
      (a) => a.status === 'excused' || a.status === 'unexcused',
    ).length;

    return {
      rank: 1,
      studentId: student.id,
      studentCode: student.studentCode,
      fullName: student.fullName,
      group: student.group,
      monitorTitle: student.monitorTitle,
      baseScore,
      bonusPoints,
      deductionPoints,
      totalScore,
      pendingCount,
      attendanceDays: studentAtt.length,
      presentDays,
      lateDays,
      absentDays,
      gradeLabel: resolveConductGrade(totalScore),
    };
  });

  // Sort by totalScore desc, then bonusPoints desc, then fewer deductions, then name
  rawRows.sort(
    (a, b) =>
      b.totalScore - a.totalScore ||
      b.bonusPoints - a.bonusPoints ||
      a.deductionPoints - b.deductionPoints ||
      a.fullName.localeCompare(b.fullName),
  );

  // Assign tie-aware rank
  let currentRank = 1;
  const studentRankings: StudentWeeklyRankingRow[] = rawRows.map((row, idx) => {
    if (idx > 0 && row.totalScore < rawRows[idx - 1].totalScore) {
      currentRank = idx + 1;
    }
    return { ...row, rank: currentRank };
  });

  // Group rankings
  const rawGroups = RANKING_GROUPS.map((group: GroupNumber) => {
    const members = studentRankings.filter((r) => r.group === group);
    const memberCount = members.length;
    const avgScore =
      memberCount > 0
        ? Number((members.reduce((s, m) => s + m.totalScore, 0) / memberCount).toFixed(1))
        : baseScore;
    const totalBonus = members.reduce((s, m) => s + m.bonusPoints, 0);
    const totalDeduction = members.reduce((s, m) => s + m.deductionPoints, 0);

    const totalAttDays = members.reduce((s, m) => s + m.attendanceDays, 0);
    const totalPresentDays = members.reduce((s, m) => s + m.presentDays, 0);
    const attendanceRate =
      totalAttDays > 0 ? Math.round((totalPresentDays / totalAttDays) * 100) : 100;

    return {
      rank: 1,
      group,
      memberCount,
      averageScore: avgScore,
      totalBonus,
      totalDeduction,
      attendanceRate,
    };
  });

  rawGroups.sort(
    (a, b) => b.averageScore - a.averageScore || b.totalBonus - a.totalBonus,
  );

  let groupRank = 1;
  const groupRankings: GroupWeeklyRankingRow[] = rawGroups.map((g, idx) => {
    if (idx > 0 && g.averageScore < rawGroups[idx - 1].averageScore) {
      groupRank = idx + 1;
    }
    return { ...g, rank: groupRank };
  });

  const averageScore =
    studentRankings.length > 0
      ? Number(
          (
            studentRankings.reduce((sum, r) => sum + r.totalScore, 0) / studentRankings.length
          ).toFixed(1),
        )
      : baseScore;

  const topStudent = studentRankings[0];
  const classStats: WeeklyClassStats = {
    averageScore,
    topStudentName: topStudent?.fullName ?? '—',
    topStudentScore: topStudent?.totalScore ?? baseScore,
    topGroup: groupRankings[0]?.group ?? null,
    totalBonusPoints: studentRankings.reduce((sum, r) => sum + r.bonusPoints, 0),
    totalDeductionPoints: studentRankings.reduce((sum, r) => sum + r.deductionPoints, 0),
    pendingLogsCount: 0,
  };

  return { studentRankings, groupRankings, classStats };
}

export function exportWeeklyRankingCsv(
  weekId: string,
  rows: StudentWeeklyRankingRow[],
): void {
  const headers = [
    'Hạng',
    'Họ và tên',
    'Tổ',
    'Điểm gốc',
    'Điểm cộng',
    'Điểm trừ',
    'Tổng điểm tuần',
    'Xếp loại',
  ];
  const body = rows.map((row) => [
    row.rank,
    row.fullName,
    `Tổ ${row.group}`,
    row.baseScore,
    row.bonusPoints,
    row.deductionPoints,
    row.totalScore,
    row.gradeLabel,
  ]);
  exportRowsToCsv(`xep-hang-thi-dua-${weekId}-${getWeekLabel(weekId)}.csv`, headers, body);
}
