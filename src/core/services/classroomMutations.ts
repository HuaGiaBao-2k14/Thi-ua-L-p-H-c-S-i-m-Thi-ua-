import type {
  AttendanceRecord,
  AttendanceStatus,
  ClassroomDataset,
  GroupNumber,
  LogApprovalStatus,
  MonitorTitle,
  ScoreLog,
  ScoringCriterion,
  StudentRecord,
  UserAccount,
} from '../types/domain';

export interface SaveStudentPayload {
  id?: string;
  studentCode: string;
  fullName: string;
  group: GroupNumber;
  monitorTitle: MonitorTitle;
  email: string;
  isActive: boolean;
}

export interface SaveCriterionPayload {
  id?: string;
  name: string;
  type: ScoringCriterion['type'];
  category: ScoringCriterion['category'];
  points: number;
  description: string;
  isActive: boolean;
}

export interface CreateScoreLogPayload {
  studentId: string;
  criterionId: string;
  date: string;
  weekId: string;
  note: string;
}

export interface AttendanceBatchItem {
  studentId: string;
  status: AttendanceStatus;
  note: string;
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function applySaveStudent(
  prev: ClassroomDataset,
  payload: SaveStudentPayload,
): ClassroomDataset {
  const isEdit = Boolean(payload.id);
  const studentId = payload.id ?? generateId('st');
  const normalizedEmail = payload.email.trim().toLowerCase();

  const nextStudent: StudentRecord = {
    id: studentId,
    studentCode: payload.studentCode.trim().toUpperCase(),
    fullName: payload.fullName.trim(),
    group: payload.group,
    monitorTitle: payload.monitorTitle,
    email: normalizedEmail,
    isActive: payload.isActive,
    joinedDate:
      prev.students.find((s) => s.id === studentId)?.joinedDate ??
      new Date().toISOString().slice(0, 10),
  };

  const students = isEdit
    ? prev.students.map((s) => (s.id === studentId ? nextStudent : s))
    : [...prev.students, nextStudent];

  const role: UserAccount['role'] =
    payload.monitorTitle === 'Thành viên' ? 'student' : 'monitor';
  const title =
    payload.monitorTitle === 'Thành viên'
      ? `Học sinh Tổ ${payload.group}`
      : payload.monitorTitle === 'Tổ trưởng'
        ? `Tổ trưởng Tổ ${payload.group}`
        : payload.monitorTitle;

  const existingAcc = prev.accounts.find((acc) => acc.studentId === studentId);
  const accounts = existingAcc
    ? prev.accounts.map((acc) =>
        acc.id === existingAcc.id
          ? {
              ...acc,
              email: normalizedEmail,
              fullName: nextStudent.fullName,
              role,
              title,
              group: payload.group,
            }
          : acc,
      )
    : [
        ...prev.accounts,
        {
          id: generateId('acc'),
          email: normalizedEmail,
          password: 'Class77TQT_@',
          fullName: nextStudent.fullName,
          role,
          title,
          studentId,
          group: payload.group,
        },
      ];

  return { ...prev, students, accounts };
}

export function applySaveCriterion(
  prev: ClassroomDataset,
  payload: SaveCriterionPayload,
): ClassroomDataset {
  const isEdit = Boolean(payload.id);
  const criterion: ScoringCriterion = {
    id: payload.id ?? generateId('cr'),
    name: payload.name.trim(),
    type: payload.type,
    category: payload.category,
    points: Math.max(1, Math.round(Math.abs(payload.points))),
    description: payload.description.trim(),
    isActive: payload.isActive,
  };
  const criteria = isEdit
    ? prev.criteria.map((c) => (c.id === criterion.id ? criterion : c))
    : [criterion, ...prev.criteria];

  return { ...prev, criteria };
}

export function applyAddScoreLog(
  prev: ClassroomDataset,
  payload: CreateScoreLogPayload,
  actor: UserAccount,
): ClassroomDataset {
  const criterion = prev.criteria.find((c) => c.id === payload.criterionId);
  if (!criterion) return prev;

  const isTeacher = actor.role === 'teacher';
  const nowIso = new Date().toISOString();
  const newLog: ScoreLog = {
    id: generateId('log'),
    studentId: payload.studentId,
    criterionId: criterion.id,
    criterionNameSnapshot: criterion.name,
    type: criterion.type,
    points: criterion.points,
    weekId: payload.weekId,
    date: payload.date,
    note: payload.note.trim(),
    recordedById: actor.id,
    recordedByName: actor.fullName,
    recordedByRole: actor.role,
    status: 'approved',
    reviewedByName: actor.fullName,
    reviewedAt: nowIso,
    createdAt: nowIso,
  };

  return { ...prev, scoreLogs: [newLog, ...prev.scoreLogs] };
}

export function applyReviewScoreLog(
  prev: ClassroomDataset,
  logId: string,
  status: Exclude<LogApprovalStatus, 'pending'>,
  reviewerName: string,
  reason?: string,
): ClassroomDataset {
  const nowIso = new Date().toISOString();
  return {
    ...prev,
    scoreLogs: prev.scoreLogs.map((log) =>
      log.id === logId
        ? {
            ...log,
            status,
            reviewedByName: reviewerName,
            reviewedAt: nowIso,
            rejectionReason:
              status === 'rejected'
                ? reason?.trim() || 'Không đạt điều kiện xác nhận'
                : undefined,
          }
        : log,
    ),
  };
}

export function applyApproveAllPendingInWeek(
  prev: ClassroomDataset,
  weekId: string,
  reviewerName: string,
): { nextDataset: ClassroomDataset; updatedCount: number } {
  const nowIso = new Date().toISOString();
  let updatedCount = 0;

  const scoreLogs = prev.scoreLogs.map((log) => {
    if (log.weekId === weekId && log.status === 'pending') {
      updatedCount += 1;
      return {
        ...log,
        status: 'approved' as const,
        reviewedByName: reviewerName,
        reviewedAt: nowIso,
      };
    }
    return log;
  });

  return {
    nextDataset: { ...prev, scoreLogs },
    updatedCount,
  };
}

export function applySaveDailyAttendance(
  prev: ClassroomDataset,
  date: string,
  weekId: string,
  entries: AttendanceBatchItem[],
  autoLogAttendanceDeductions: boolean,
  actor: UserAccount,
): ClassroomDataset {
  const nowIso = new Date().toISOString();
  const updatedMap = new Map<string, AttendanceRecord>();
  for (const item of prev.attendance) {
    updatedMap.set(`${item.date}::${item.studentId}`, item);
  }

  const autoLogs: ScoreLog[] = [];
  const lateCriterion = prev.criteria.find(
    (c) =>
      c.type === 'deduction' &&
      (c.name.toLowerCase().includes('đi trễ') || c.name.toLowerCase().includes('đi học muộn')) &&
      c.isActive,
  );
  const unexcusedCriterion = prev.criteria.find(
    (c) =>
      c.type === 'deduction' &&
      (c.name.toLowerCase().includes('nghỉ không') || c.name.toLowerCase().includes('trốn tiết')) &&
      c.isActive,
  );

  for (const entry of entries) {
    const key = `${date}::${entry.studentId}`;
    const existing = updatedMap.get(key);
    updatedMap.set(key, {
      id: existing?.id ?? `att-${date}-${entry.studentId}`,
      studentId: entry.studentId,
      date,
      weekId,
      status: entry.status,
      note: entry.note.trim(),
      recordedById: actor.id,
      recordedByName: actor.fullName,
      updatedAt: nowIso,
    });

    if (autoLogAttendanceDeductions && (entry.status === 'late' || entry.status === 'unexcused')) {
      const targetCriterion = entry.status === 'late' ? lateCriterion : unexcusedCriterion;
      if (targetCriterion) {
        const alreadyLogged = prev.scoreLogs.some(
          (l) =>
            l.studentId === entry.studentId &&
            l.date === date &&
            l.criterionId === targetCriterion.id,
        );
        if (!alreadyLogged) {
          autoLogs.push({
            id: generateId('log'),
            studentId: entry.studentId,
            criterionId: targetCriterion.id,
            criterionNameSnapshot: targetCriterion.name,
            type: 'deduction',
            points: targetCriterion.points,
            weekId,
            date,
            note: entry.note.trim() || `Tự động ghi nhận từ điểm danh ngày ${date}`,
            recordedById: actor.id,
            recordedByName: actor.fullName,
            recordedByRole: actor.role,
            status: 'approved',
            reviewedByName: actor.fullName,
            reviewedAt: nowIso,
            createdAt: nowIso,
          });
        }
      }
    }
  }

  return {
    ...prev,
    attendance: Array.from(updatedMap.values()),
    scoreLogs: autoLogs.length > 0 ? [...autoLogs, ...prev.scoreLogs] : prev.scoreLogs,
  };
}
