import type { GroupNumber, MonitorTitle } from '../../core/types/domain';

export interface RosterFilterState {
  search: string;
  group: GroupNumber | 'all';
}

export interface StudentFormValues {
  id?: string;
  studentCode: string;
  fullName: string;
  group: GroupNumber;
  monitorTitle: MonitorTitle;
  email: string;
  isActive: boolean;
}

export interface RosterSummary {
  totalStudents: number;
  activeStudents: number;
  monitorCount: number;
  byGroup: Record<GroupNumber, number>;
}
