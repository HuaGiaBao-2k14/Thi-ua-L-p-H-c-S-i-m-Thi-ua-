import type { ClassroomDataset } from '../../../core/types/domain';
import type { PersonalStandingSummary } from '../types';

function resolveGradeLabel(score: number): string {
  if (score >= 105) return 'Xuất sắc';
  if (score >= 95) return 'Tốt';
  if (score >= 85) return 'Khá';
  return 'Cần cố gắng';
}

export function buildPersonalStanding(
  dataset: ClassroomDataset,
  studentId: string,
  weekId: string,
): PersonalStandingSummary | null {
  const student = dataset.students.find((s) => s.id === studentId);
  if (!student) return null;

  const baseScore = dataset.settings.baseWeeklyScore;
  const activeStudents = dataset.students.filter((s) => s.isActive);
  const weekLogs = dataset.scoreLogs.filter((l) => l.weekId === weekId);

  const computedScores = activeStudents
    .map((member) => {
      const memberLogs = weekLogs.filter(
        (l) => l.studentId === member.id && l.status !== 'rejected',
      );
      const bonus = memberLogs
        .filter((l) => l.type === 'bonus')
        .reduce((sum, l) => sum + l.points, 0);
      const deduction = memberLogs
        .filter((l) => l.type === 'deduction')
        .reduce((sum, l) => sum + l.points, 0);
      return {
        studentId: member.id,
        group: member.group,
        totalScore: baseScore + bonus - deduction,
        bonus,
        deduction,
      };
    })
    .sort((a, b) => b.totalScore - a.totalScore || b.bonus - a.bonus);

  const selfScoreObj = computedScores.find((s) => s.studentId === studentId) ?? {
    studentId,
    group: student.group,
    totalScore: baseScore,
    bonus: 0,
    deduction: 0,
  };

  // Tie-aware class rank
  const higherInClass = computedScores.filter((s) => s.totalScore > selfScoreObj.totalScore).length;
  const classRank = higherInClass + 1;

  const groupPeers = computedScores.filter((s) => s.group === student.group);
  const higherInGroup = groupPeers.filter((s) => s.totalScore > selfScoreObj.totalScore).length;
  const groupRank = higherInGroup + 1;

  const personalLogs = weekLogs
    .filter((l) => l.studentId === studentId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  const pendingCount = 0;

  const attendanceHistory = dataset.attendance
    .filter((a) => a.studentId === studentId && a.weekId === weekId)
    .sort((a, b) => b.date.localeCompare(a.date));

  const presentCount = attendanceHistory.filter((a) => a.status === 'present').length;
  const attendanceRate =
    attendanceHistory.length > 0
      ? Math.round((presentCount / attendanceHistory.length) * 100)
      : 100;

  return {
    student,
    baseScore,
    approvedBonus: selfScoreObj.bonus,
    approvedDeduction: selfScoreObj.deduction,
    totalScore: selfScoreObj.totalScore,
    classRank,
    totalClassStudents: activeStudents.length,
    groupRank,
    totalGroupStudents: groupPeers.length,
    pendingCount,
    gradeLabel: resolveGradeLabel(selfScoreObj.totalScore),
    attendanceRate,
    logs: personalLogs,
    attendanceHistory,
  };
}
