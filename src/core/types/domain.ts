export type UserRole = 'teacher' | 'monitor' | 'student';

export type MonitorTitle =
  | 'Lớp trưởng'
  | 'Lớp phó học tập 1'
  | 'Lớp phó học tập 2'
  | 'Lớp phó lao động'
  | 'Lớp phó kỉ luật'
  | 'Lớp phó văn thể mỹ'
  | 'Lớp phó học tập'
  | 'Tổ trưởng'
  | 'Thành viên';

export type GroupNumber = 1 | 2 | 3;

export interface UserAccount {
  id: string;
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  title: string;
  studentId?: string;
  group?: GroupNumber;
}

export interface StudentRecord {
  id: string;
  studentCode: string;
  fullName: string;
  group: GroupNumber;
  monitorTitle: MonitorTitle;
  email: string;
  isActive: boolean;
  joinedDate: string;
}

export type CriterionType = 'bonus' | 'deduction';

export type CriterionCategory =
  | 'Ý thức học tập'
  | 'Tác phong – Nề nếp'
  | 'Lao động – Trực nhật'
  | 'Tham gia các hoạt động tập thể'
  | 'Học tập'
  | 'Nề nếp'
  | 'Chuyên cần'
  | 'Phong trào';

export interface ScoringCriterion {
  id: string;
  name: string;
  type: CriterionType;
  category: CriterionCategory;
  points: number; // Always stored as positive integer; sign derived from type
  description: string;
  isActive: boolean;
}

export type LogApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ScoreLog {
  id: string;
  studentId: string;
  criterionId: string;
  criterionNameSnapshot: string;
  type: CriterionType;
  points: number; // Positive integer; sign derived from type
  weekId: string;
  date: string; // YYYY-MM-DD
  note: string;
  recordedById: string;
  recordedByName: string;
  recordedByRole: UserRole;
  status: LogApprovalStatus;
  reviewedByName?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  createdAt: string;
}

export type AttendanceStatus = 'present' | 'late' | 'excused' | 'unexcused';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  weekId: string;
  status: AttendanceStatus;
  note: string;
  recordedById: string;
  recordedByName: string;
  updatedAt: string;
}

export interface WeekOption {
  id: string;
  label: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  isCurrent?: boolean;
}

export interface ClassroomSettings {
  className: string;
  schoolYear: string;
  homeroomTeacherName: string;
  baseWeeklyScore: number;
  currentWeekId: string;
}

export interface ClassroomDataset {
  version: number;
  settings: ClassroomSettings;
  accounts: UserAccount[];
  students: StudentRecord[];
  criteria: ScoringCriterion[];
  scoreLogs: ScoreLog[];
  attendance: AttendanceRecord[];
}
