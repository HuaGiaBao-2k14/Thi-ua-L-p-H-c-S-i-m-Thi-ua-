import type { GroupNumber, StudentRecord } from '../../../core/types/domain';
import type { RosterFilterState, RosterSummary, StudentFormValues } from '../types';

export function filterStudents(
  students: StudentRecord[],
  filter: RosterFilterState,
): StudentRecord[] {
  const query = filter.search.trim().toLowerCase();
  return students
    .filter((student) => {
      if (filter.group !== 'all' && student.group !== filter.group) {
        return false;
      }
      if (!query) return true;
      return (
        student.fullName.toLowerCase().includes(query) ||
        student.studentCode.toLowerCase().includes(query) ||
        student.email.toLowerCase().includes(query) ||
        student.monitorTitle.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => a.group - b.group || a.studentCode.localeCompare(b.studentCode));
}

export function buildRosterSummary(students: StudentRecord[]): RosterSummary {
  const byGroup: Record<GroupNumber, number> = { 1: 0, 2: 0, 3: 0 };
  let activeStudents = 0;
  let monitorCount = 0;

  for (const s of students) {
    byGroup[s.group] += 1;
    if (s.isActive) activeStudents += 1;
    if (s.monitorTitle !== 'Thành viên') monitorCount += 1;
  }

  return {
    totalStudents: students.length,
    activeStudents,
    monitorCount,
    byGroup,
  };
}

export function validateStudentForm(
  values: StudentFormValues,
  existingStudents: StudentRecord[],
): string | null {
  if (!values.studentCode.trim()) return 'Vui lòng nhập mã học sinh.';
  if (!values.fullName.trim()) return 'Vui lòng nhập họ và tên học sinh.';
  if (!values.email.trim() || !values.email.includes('@')) {
    return 'Vui lòng nhập email hợp lệ để tạo tài khoản đăng nhập.';
  }

  const normalizedCode = values.studentCode.trim().toUpperCase();
  const duplicateCode = existingStudents.find(
    (s) => s.studentCode.toUpperCase() === normalizedCode && s.id !== values.id,
  );
  if (duplicateCode) {
    return `Mã học sinh ${normalizedCode} đã tồn tại trong lớp.`;
  }

  const normalizedEmail = values.email.trim().toLowerCase();
  const duplicateEmail = existingStudents.find(
    (s) => s.email.toLowerCase() === normalizedEmail && s.id !== values.id,
  );
  if (duplicateEmail) {
    return `Email ${normalizedEmail} đã được gán cho học sinh khác.`;
  }

  return null;
}

export function createNextStudentCode(existingStudents: StudentRecord[]): string {
  const numericSuffixes = existingStudents
    .map((s) => Number.parseInt(s.studentCode.replace(/\D/g, ''), 10))
    .filter((num) => Number.isFinite(num));
  const nextNumber = numericSuffixes.length > 0 ? Math.max(...numericSuffixes) + 1 : 1201;
  return `HS${nextNumber}`;
}
