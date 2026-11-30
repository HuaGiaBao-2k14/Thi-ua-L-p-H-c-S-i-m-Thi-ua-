export interface ApiKeyItem {
  id: string;
  key: string;
  name: string;
  priority: number;
  createdAt: string;
  updatedAt?: string;
}

export interface AiWeeklyInputStudent {
  stt: number;
  fullname: string;
  group: number;
  role: string;
  weekly_score: number;
  positive_actions: string;
  violations: string;
}

export interface AiWeeklyInputPayload {
  class_name: string;
  homeroom_teacher: string;
  school_year: string;
  week_id: string;
  week_label: string;
  base_weekly_score: number;
  total_students: number;
  students: AiWeeklyInputStudent[];
  recorded_incidents_count: number;
}

export interface AiAnalysisRecord {
  id: string;
  weekId: string;
  weekLabel: string;
  analyzedAt: string;
  analyzedBy: string;
  keyUsedMasked: string;
  inputJson: string;
  content: string;
  isSuccess: boolean;
}

export interface AiRequestError {
  status?: number;
  statusText?: string;
  message: string;
  advice: string;
}
