import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Alert, Snackbar } from '@mui/material';
import { AuthContext } from './AuthContext';
import {
  applyAddScoreLog,
  applyApproveAllPendingInWeek,
  applyReviewScoreLog,
  applySaveCriterion,
  applySaveDailyAttendance,
  applySaveStudent,
  type AttendanceBatchItem,
  type CreateScoreLogPayload,
  type SaveCriterionPayload,
  type SaveStudentPayload,
} from '../services/classroomMutations';
import { storageService } from '../services/storage';
import {
  addStudentToFirestore,
  deleteCriterionFromFirestore,
  deleteScoreLogFromFirestore,
  deleteStudentFromFirestore,
  reviewScoreLogInFirestore,
  saveCriterionToFirestore,
  saveScoreLogToFirestore,
  saveSettingsToFirestore,
  subscribeClassListFromFirestore,
  subscribeCriteriaFromFirestore,
  subscribeScoreLogsFromFirestore,
  subscribeSettingsFromFirestore,
  toggleCriterionActiveInFirestore,
  updateStudentInFirestore,
  updateStudentWeeklyPointsAndNotes,
} from '../services/firestoreClassroomService';
import { getWeekIndex, resolveCurrentRealtimeWeekId } from '../utils/dateWeek';
import type { ClassroomDataset, LogApprovalStatus, MonitorTitle, ScoreLog, StudentRecord } from '../types/domain';

export type {
  AttendanceBatchItem,
  CreateScoreLogPayload,
  SaveCriterionPayload,
  SaveStudentPayload,
};

interface ToastState {
  open: boolean;
  message: string;
  severity: 'success' | 'info' | 'warning' | 'error';
}

export interface ClassroomContextValue {
  dataset: ClassroomDataset;
  selectedWeekId: string;
  setSelectedWeekId: (weekId: string) => void;
  saveStudent: (payload: SaveStudentPayload) => void;
  deleteStudent: (studentId: string) => void;
  saveCriterion: (payload: SaveCriterionPayload) => void;
  toggleCriterionActive: (criterionId: string) => void;
  deleteCriterion: (criterionId: string) => void;
  addScoreLog: (payload: CreateScoreLogPayload) => void;
  addBatchScoreLogs: (payloads: CreateScoreLogPayload[]) => Promise<void>;
  deleteScoreLog: (logId: string) => void;
  reviewScoreLog: (logId: string, status: Exclude<LogApprovalStatus, 'pending'>, reason?: string) => void;
  approveAllPendingInWeek: (weekId: string) => number;
  saveDailyAttendance: (
    date: string,
    weekId: string,
    entries: AttendanceBatchItem[],
    autoLogAttendanceDeductions: boolean,
  ) => void;
  updateBaseWeeklyScore: (baseScore: number) => void;
  resetDemoData: () => void;
  notify: (message: string, severity?: ToastState['severity']) => void;
}

export const ClassroomContext = createContext<ClassroomContextValue | null>(null);

interface ClassroomProviderProps {
  children: ReactNode;
}

export function ClassroomProvider({ children }: ClassroomProviderProps) {
  const authContext = useContext(AuthContext);
  const [dataset, setDataset] = useState<ClassroomDataset>(() => storageService.loadDataset());
  const [selectedWeekId, setSelectedWeekId] = useState<string>(
    () => resolveCurrentRealtimeWeekId(),
  );
  const [toast, setToast] = useState<ToastState>({
    open: false,
    message: '',
    severity: 'success',
  });

  const notify = useCallback((message: string, severity: ToastState['severity'] = 'success') => {
    setToast({ open: true, message, severity });
  }, []);

  const commitDataset = useCallback((updater: (prev: ClassroomDataset) => ClassroomDataset) => {
    setDataset((prev) => updater(prev));
  }, []);

  // Đồng bộ toàn bộ dữ liệu từ Firestore (học sinh, tiêu chí, điểm cộng/trừ, cài đặt)
  useEffect(() => {
    const unsubscribeStudents = subscribeClassListFromFirestore(
      (firestoreStudents) => {
        if (firestoreStudents.length > 0) {
          setDataset((prev) => {
            const mappedStudents: StudentRecord[] = firestoreStudents.map((doc) => ({
              id: doc.id,
              studentCode: `HS${String(doc.stt).padStart(2, '0')}`,
              fullName: doc.fullname,
              group: doc.group || 1,
              monitorTitle: (doc.monitorTitle as MonitorTitle) || 'Thành viên',
              email: doc.email || `hs${doc.stt}@thcs-tranquoctoan.edu.vn`,
              isActive: true,
              joinedDate: '2026-09-01',
            }));
            return { ...prev, students: mappedStudents };
          });
        }
      },
      (err) => {
        console.warn('Realtime listener Firestore class-list:', err);
      },
    );

    const unsubscribeCriteria = subscribeCriteriaFromFirestore(
      (firestoreCriteria) => {
        if (firestoreCriteria.length > 0) {
          setDataset((prev) => ({ ...prev, criteria: firestoreCriteria }));
        }
      },
      (err) => {
        console.warn('Realtime listener Firestore citeria:', err);
      },
    );

    const unsubscribeScoreLogs = subscribeScoreLogsFromFirestore(
      (firestoreLogs) => {
        setDataset((prev) => ({ ...prev, scoreLogs: firestoreLogs }));
      },
      (err) => {
        console.warn('Realtime listener Firestore score-logs:', err);
      },
    );

    const unsubscribeSettings = subscribeSettingsFromFirestore((firestoreSettings) => {
      setDataset((prev) => ({ ...prev, settings: firestoreSettings }));
    });

    return () => {
      unsubscribeStudents();
      unsubscribeCriteria();
      unsubscribeScoreLogs();
      unsubscribeSettings();
    };
  }, []);

  // Helper đồng bộ điểm và ưu/khuyết điểm tuần lên Firestore collection "class-list"
  const syncStudentWeeklyToFirestore = useCallback(
    async (studentId: string, weekId: string, currentDataset: ClassroomDataset) => {
      try {
        const weekIndex = getWeekIndex(weekId);
        const baseScore = currentDataset.settings.baseWeeklyScore;
        const student = currentDataset.students.find((s) => s.id === studentId);
        const studentLogs = currentDataset.scoreLogs.filter(
          (l) => l.studentId === studentId && l.weekId === weekId && l.status !== 'rejected',
        );
        const bonusLogs = studentLogs.filter((l) => l.type === 'bonus');
        const deductionLogs = studentLogs.filter((l) => l.type === 'deduction');

        const bonusPts = bonusLogs.reduce((sum, l) => sum + l.points, 0);
        const deductPts = deductionLogs.reduce((sum, l) => sum + l.points, 0);
        const totalScore = baseScore + bonusPts - deductPts;

        const goodNotes =
          bonusLogs.length > 0
            ? bonusLogs.map((l) => l.criterionNameSnapshot || l.note || 'Tích cực').join('; ')
            : 'Not update yet';

        const badNotes =
          deductionLogs.length > 0
            ? deductionLogs.map((l) => l.criterionNameSnapshot || l.note || 'Vi phạm').join('; ')
            : 'Not update yet';

        await updateStudentWeeklyPointsAndNotes(
          studentId,
          weekIndex,
          totalScore,
          goodNotes,
          badNotes,
          student?.fullName,
        );
      } catch (err) {
        console.warn('Không thể đồng bộ điểm tuần lên Firestore class-list:', err);
      }
    },
    [],
  );

  const saveStudent = useCallback(
    async (payload: SaveStudentPayload) => {
      commitDataset((prev) => applySaveStudent(prev, payload));
      authContext?.refreshAccounts();

      try {
        if (payload.id) {
          await updateStudentInFirestore(payload.id, {
            fullname: payload.fullName,
            group: payload.group,
            monitorTitle: payload.monitorTitle,
            email: payload.email,
          });
        } else {
          await addStudentToFirestore({
            fullname: payload.fullName,
            group: payload.group,
            monitorTitle: payload.monitorTitle,
            email: payload.email,
          });
        }
      } catch (err) {
        console.warn('Lỗi lưu học sinh vào Firestore class-list:', err);
      }

      notify(payload.id ? 'Đã cập nhật thông tin học sinh lên Firestore.' : 'Đã thêm học sinh mới vào Firestore class-list.');
    },
    [authContext, commitDataset, notify],
  );

  const deleteStudent = useCallback(
    async (studentId: string) => {
      commitDataset((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== studentId),
        accounts: prev.accounts.filter((a) => a.studentId !== studentId),
        scoreLogs: prev.scoreLogs.filter((l) => l.studentId !== studentId),
        attendance: prev.attendance.filter((r) => r.studentId !== studentId),
      }));
      authContext?.refreshAccounts();

      try {
        await deleteStudentFromFirestore(studentId);
      } catch (err) {
        console.warn('Lỗi xóa học sinh khỏi Firestore class-list:', err);
      }

      notify('Đã xóa học sinh khỏi danh sách lớp trên Firestore.', 'info');
    },
    [authContext, commitDataset, notify],
  );

  const saveCriterion = useCallback(
    async (payload: SaveCriterionPayload) => {
      commitDataset((prev) => applySaveCriterion(prev, payload));
      try {
        await saveCriterionToFirestore(payload);
      } catch (err) {
        console.warn('Lỗi lưu tiêu chí lên Firestore citeria:', err);
      }
      notify(payload.id ? 'Đã cập nhật tiêu chí lên Firestore.' : 'Đã thêm tiêu chí mới lên Firestore.');
    },
    [commitDataset, notify],
  );

  const toggleCriterionActive = useCallback(
    async (criterionId: string) => {
      let nextActive = false;
      commitDataset((prev) => {
        const target = prev.criteria.find((c) => c.id === criterionId);
        nextActive = target ? !target.isActive : true;
        return {
          ...prev,
          criteria: prev.criteria.map((c) =>
            c.id === criterionId ? { ...c, isActive: !c.isActive } : c,
          ),
        };
      });
      try {
        await toggleCriterionActiveInFirestore(criterionId, nextActive);
      } catch (err) {
        console.warn('Lỗi cập nhật trạng thái tiêu chí trên Firestore citeria:', err);
      }
      notify('Đã thay đổi trạng thái áp dụng trên Firestore.', 'info');
    },
    [commitDataset, notify],
  );

  const deleteCriterion = useCallback(
    async (criterionId: string) => {
      commitDataset((prev) => ({
        ...prev,
        criteria: prev.criteria.filter((c) => c.id !== criterionId),
      }));
      try {
        await deleteCriterionFromFirestore(criterionId);
      } catch (err) {
        console.warn('Lỗi xóa tiêu chí trên Firestore citeria:', err);
      }
      notify('Đã xóa tiêu chí khỏi Firestore.', 'info');
    },
    [commitDataset, notify],
  );

  const addScoreLog = useCallback(
    async (payload: CreateScoreLogPayload) => {
      const actor = authContext?.currentUser;
      if (!actor) return;
      let newLog: ScoreLog | null = null;
      let nextState: ClassroomDataset | null = null;
      commitDataset((prev) => {
        const next = applyAddScoreLog(prev, payload, actor);
        newLog = next.scoreLogs[0];
        nextState = next;
        return next;
      });
      if (newLog) {
        try {
          await saveScoreLogToFirestore(newLog);
        } catch (err) {
          console.warn('Lỗi lưu phiếu điểm lên Firestore score-logs:', err);
        }
      }
      if (nextState) {
        syncStudentWeeklyToFirestore(payload.studentId, payload.weekId, nextState);
      }
      notify('Đã ghi nhận điểm và tự động cập nhật bảng xếp hạng & Firestore.');
    },
    [authContext, commitDataset, notify, syncStudentWeeklyToFirestore],
  );

  const addBatchScoreLogs = useCallback(
    async (payloads: CreateScoreLogPayload[]) => {
      const actor = authContext?.currentUser;
      if (!actor || payloads.length === 0) return;

      const newLogs: ScoreLog[] = [];
      let nextState: ClassroomDataset | null = null;

      commitDataset((prev) => {
        let current = prev;
        for (const payload of payloads) {
          current = applyAddScoreLog(current, payload, actor);
          newLogs.push(current.scoreLogs[0]);
        }
        nextState = current;
        return current;
      });

      for (const log of newLogs) {
        try {
          await saveScoreLogToFirestore(log);
        } catch (err) {
          console.warn('Lỗi lưu log batch lên Firestore:', err);
        }
      }

      if (nextState) {
        const uniqueStudentIds = Array.from(new Set(payloads.map((p) => p.studentId)));
        for (const studentId of uniqueStudentIds) {
          syncStudentWeeklyToFirestore(studentId, payloads[0].weekId, nextState);
        }
      }

      notify(`Đã ghi nhận điểm cho ${payloads.length} học sinh và tự động cập nhật Firestore.`);
    },
    [authContext, commitDataset, notify, syncStudentWeeklyToFirestore],
  );

  const deleteScoreLog = useCallback(
    async (logId: string) => {
      let targetStudentId = '';
      let targetWeekId = '';
      let nextState: ClassroomDataset | null = null;
      commitDataset((prev) => {
        const found = prev.scoreLogs.find((l) => l.id === logId);
        if (found) {
          targetStudentId = found.studentId;
          targetWeekId = found.weekId;
        }
        const next = {
          ...prev,
          scoreLogs: prev.scoreLogs.filter((l) => l.id !== logId),
        };
        nextState = next;
        return next;
      });
      try {
        await deleteScoreLogFromFirestore(logId);
      } catch (err) {
        console.warn('Lỗi xóa phiếu điểm trên Firestore score-logs:', err);
      }
      if (nextState && targetStudentId && targetWeekId) {
        syncStudentWeeklyToFirestore(targetStudentId, targetWeekId, nextState);
      }
      notify('Đã xóa phiếu ghi nhận điểm khỏi Firestore.', 'info');
    },
    [commitDataset, notify, syncStudentWeeklyToFirestore],
  );

  const reviewScoreLog = useCallback(
    async (logId: string, status: Exclude<LogApprovalStatus, 'pending'>, reason?: string) => {
      const reviewerName = authContext?.currentUser?.fullName ?? 'Giáo viên chủ nhiệm';
      commitDataset((prev) => applyReviewScoreLog(prev, logId, status, reviewerName, reason));
      try {
        await reviewScoreLogInFirestore(logId, status, reviewerName, reason);
      } catch (err) {
        console.warn('Lỗi duyệt phiếu điểm trên Firestore score-logs:', err);
      }
      notify(
        status === 'approved'
          ? 'Đã xác nhận phiếu điểm và cập nhật bảng xếp hạng.'
          : 'Đã từ chối phiếu điểm.',
        status === 'approved' ? 'success' : 'warning',
      );
    },
    [authContext, commitDataset, notify],
  );

  const approveAllPendingInWeek = useCallback(
    (weekId: string): number => {
      const reviewerName = authContext?.currentUser?.fullName ?? 'Giáo viên chủ nhiệm';
      let count = 0;
      commitDataset((prev) => {
        const result = applyApproveAllPendingInWeek(prev, weekId, reviewerName);
        count = result.updatedCount;
        return result.nextDataset;
      });
      if (count > 0) {
        notify(`Đã xác nhận hàng loạt ${count} phiếu điểm trong tuần.`);
      } else {
        notify('Không có phiếu điểm chờ duyệt trong tuần này.', 'info');
      }
      return count;
    },
    [authContext, commitDataset, notify],
  );

  const saveDailyAttendance = useCallback(
    (
      date: string,
      weekId: string,
      entries: AttendanceBatchItem[],
      autoLogAttendanceDeductions: boolean,
    ) => {
      const actor = authContext?.currentUser;
      if (!actor) return;
      commitDataset((prev) =>
        applySaveDailyAttendance(prev, date, weekId, entries, autoLogAttendanceDeductions, actor),
      );
    },
    [authContext, commitDataset],
  );

  const updateBaseWeeklyScore = useCallback(
    async (baseScore: number) => {
      const clamped = Math.max(50, Math.min(200, Math.round(baseScore)));
      commitDataset((prev) => ({
        ...prev,
        settings: { ...prev.settings, baseWeeklyScore: clamped },
      }));
      try {
        await saveSettingsToFirestore({ baseWeeklyScore: clamped });
      } catch (err) {
        console.warn('Lỗi lưu điểm gốc lên Firestore:', err);
      }
      notify(`Đã cập nhật điểm gốc đầu tuần thành ${clamped} điểm lên Firestore.`);
    },
    [commitDataset, notify],
  );

  const resetDemoData = useCallback(() => {
    const fresh = storageService.resetDataset();
    setDataset(fresh);
    setSelectedWeekId(fresh.settings.currentWeekId);
    authContext?.refreshAccounts();
    notify('Đã khôi phục toàn bộ dữ liệu mẫu ban đầu.', 'info');
  }, [authContext, notify]);

  const value = useMemo<ClassroomContextValue>(
    () => ({
      dataset,
      selectedWeekId,
      setSelectedWeekId,
      saveStudent,
      deleteStudent,
      saveCriterion,
      toggleCriterionActive,
      deleteCriterion,
      addScoreLog,
      addBatchScoreLogs,
      deleteScoreLog,
      reviewScoreLog,
      approveAllPendingInWeek,
      saveDailyAttendance,
      updateBaseWeeklyScore,
      resetDemoData,
      notify,
    }),
    [
      addBatchScoreLogs,
      addScoreLog,
      approveAllPendingInWeek,
      dataset,
      deleteCriterion,
      deleteScoreLog,
      deleteStudent,
      notify,
      resetDemoData,
      reviewScoreLog,
      saveCriterion,
      saveDailyAttendance,
      saveStudent,
      selectedWeekId,
      toggleCriterionActive,
      updateBaseWeeklyScore,
    ],
  );

  return (
    <ClassroomContext.Provider value={value}>
      {children}
      <Snackbar
        open={toast.open}
        autoHideDuration={3200}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          severity={toast.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </ClassroomContext.Provider>
  );
}
