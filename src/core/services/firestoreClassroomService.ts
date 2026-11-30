import {
  collection,
  doc,
  getDocs,
  getDoc,
  query,
  where,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';
import type { ClassroomSettings, ScoreLog, ScoringCriterion, UserAccount } from '../types/domain';
import { SEED_ACCOUNTS } from '../constants/seedData';

export interface ClassStudentDoc {
  id: string;
  stt: number;
  fullname: string;
  weeks_pts: number[];
  weeks_good: string[];
  weeks_bad: string[];
  group?: 1 | 2 | 3;
  monitorTitle?: string;
  email?: string;
}

export function createDefaultWeeksPts(): number[] {
  return Array(35).fill(-1);
}

export function createDefaultWeeksText(): string[] {
  return Array(35).fill('Not update yet');
}

/**
 * Tự động tạo các tài khoản ban đầu trong Firestore collection "users" nếu collection rỗng.
 */
export async function ensureDefaultUsersSeeded(): Promise<void> {
  try {
    const usersCol = collection(db, 'users');
    const snap = await getDocs(usersCol);
    if (!snap.empty) return;

    // Seed default accounts from SEED_ACCOUNTS
    for (const acc of SEED_ACCOUNTS) {
      const username = acc.email.includes('@') ? acc.email.split('@')[0] : acc.id;
      const userRef = doc(usersCol, acc.id);
      await setDoc(userRef, {
        username,
        email: acc.email,
        password: acc.password,
        fullName: acc.fullName,
        role: acc.role,
        title: acc.title,
        group: acc.group ?? 1,
      });

      // Alias cho tổ trưởng nếu dùng tt1, tt2, tt3
      if (username.startsWith('totruong')) {
        const shortUsername = username.replace('totruong', 'tt');
        const aliasRef = doc(usersCol, `alias-${shortUsername}`);
        await setDoc(aliasRef, {
          username: shortUsername,
          email: acc.email,
          password: acc.password,
          fullName: acc.fullName,
          role: acc.role,
          title: acc.title,
          group: acc.group ?? 1,
        });
      }
    }

    // Also ensure special account 'hocsinh' exists
    const hocSinhRef = doc(usersCol, 'hocsinh@thcs-tranquoctoan.edu.vn');
    await setDoc(hocSinhRef, {
      username: 'hocsinh',
      email: 'hocsinh@thcs-tranquoctoan.edu.vn',
      password: 'Class77TQT_@',
      fullName: 'Học sinh',
      role: 'student',
      title: 'Học sinh',
      group: 1,
    });
  } catch (err) {
    console.warn('Lưu ý: Không thể tự động seed users trên Firestore (kiểm tra quyền rules):', err);
  }
}

/**
 * Xác thực người dùng bằng Firestore collection "users".
 * Query Firestore where("username", "==", ...) và so sánh password trực tiếp.
 */
export async function authenticateWithFirestore(
  usernameInput: string,
  passwordInput: string,
): Promise<{ success: boolean; user?: UserAccount; error?: string }> {
  try {
    const rawUsername = usernameInput.trim();
    const cleanPassword = passwordInput.trim();

    if (!rawUsername || !cleanPassword) {
      return { success: false, error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' };
    }

    const cleanUsername = rawUsername.toLowerCase();
    const userPart = cleanUsername.includes('@') ? cleanUsername.split('@')[0] : cleanUsername;

    const usersCol = collection(db, 'users');

    // 1. Thử lấy nhanh theo document ID (userPart hoặc cleanUsername)
    let userDoc: any = null;
    try {
      const directDoc = await getDoc(doc(usersCol, userPart));
      if (directDoc.exists()) {
        userDoc = directDoc;
      } else {
        const emailDoc = await getDoc(doc(usersCol, cleanUsername));
        if (emailDoc.exists()) {
          userDoc = emailDoc;
        }
      }
    } catch (docErr) {
      console.warn('Tra cứu directDoc:', docErr);
    }

    // 2. Nếu chưa tìm thấy, query where("username", "==", ...) hoặc where("email", "==", ...)
    if (!userDoc) {
      // Query username khớp userPart
      let snap = await getDocs(query(usersCol, where('username', '==', userPart)));
      if (snap.empty) {
        snap = await getDocs(query(usersCol, where('username', '==', cleanUsername)));
      }
      if (snap.empty) {
        snap = await getDocs(query(usersCol, where('email', '==', cleanUsername)));
      }
      if (snap.empty) {
        snap = await getDocs(query(usersCol, where('email', '==', `${userPart}@thcs-tranquoctoan.edu.vn`)));
      }

      // Nếu collection vẫn rỗng, đảm bảo đã seed dữ liệu và truy vấn lại
      if (snap.empty) {
        const allUsersSnap = await getDocs(usersCol);
        if (allUsersSnap.empty) {
          await ensureDefaultUsersSeeded();
          const retryDirect = await getDoc(doc(usersCol, userPart));
          if (retryDirect.exists()) {
            userDoc = retryDirect;
          } else {
            const retrySnap = await getDocs(query(usersCol, where('username', '==', userPart)));
            if (!retrySnap.empty) {
              userDoc = retrySnap.docs[0];
            }
          }
        }
      } else {
        userDoc = snap.docs[0];
      }
    }

    if (!userDoc || !userDoc.exists()) {
      return { success: false, error: 'Sai tài khoản hoặc mật khẩu' };
    }

    const data = userDoc.data();

    // So sánh chuỗi mật khẩu trực tiếp theo yêu cầu
    if (data.password !== cleanPassword) {
      return { success: false, error: 'Sai tài khoản hoặc mật khẩu' };
    }

    const user: UserAccount = {
      id: userDoc.id,
      email: data.email || `${data.username}@thcs-tranquoctoan.edu.vn`,
      password: data.password,
      fullName: data.fullName || data.username,
      role: data.role || 'student',
      title: data.title || (data.role === 'teacher' ? 'GVCN lớp 7/7' : 'Học sinh'),
      group: data.group,
      studentId: data.studentId,
    };

    return { success: true, user };
  } catch (err: any) {
    console.error('Lỗi truy vấn Firestore users:', err);
    const code = err?.code || '';
    if (code === 'permission-denied') {
      return {
        success: false,
        error: 'Lỗi quyền Firestore (permission-denied): Cần mở quyền read/write trong Firestore Rules trên Firebase Console!',
      };
    }
    if (code === 'unavailable') {
      return {
        success: false,
        error: 'Không thể kết nối đến máy chủ Firestore (vui lòng kiểm tra mạng).',
      };
    }
    return {
      success: false,
      error: 'Sai tài khoản hoặc mật khẩu',
    };
  }
}

/**
 * Lấy toàn bộ danh sách lớp từ Firestore collection "class-list"
 */
export async function getClassListFromFirestore(): Promise<ClassStudentDoc[]> {
  const classListCol = collection(db, 'class-list');
  const snap = await getDocs(classListCol);
  const students: ClassStudentDoc[] = [];

  snap.forEach((d) => {
    const data = d.data();
    students.push({
      id: d.id,
      stt: typeof data.stt === 'number' ? data.stt : 0,
      fullname: data.fullname || '',
      weeks_pts: Array.isArray(data.weeks_pts) ? data.weeks_pts : createDefaultWeeksPts(),
      weeks_good: Array.isArray(data.weeks_good) ? data.weeks_good : createDefaultWeeksText(),
      weeks_bad: Array.isArray(data.weeks_bad) ? data.weeks_bad : createDefaultWeeksText(),
      group: data.group || 1,
      monitorTitle: data.monitorTitle || 'Thành viên',
      email: data.email,
    });
  });

  return students.sort((a, b) => a.stt - b.stt);
}

/**
 * Lắng nghe realtime các cập nhật danh sách lớp từ Firestore collection "class-list"
 */
export function subscribeClassListFromFirestore(
  onUpdate: (students: ClassStudentDoc[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const classListCol = collection(db, 'class-list');
  return onSnapshot(
    classListCol,
    (snap) => {
      const students: ClassStudentDoc[] = [];
      snap.forEach((d) => {
        const data = d.data();
        students.push({
          id: d.id,
          stt: typeof data.stt === 'number' ? data.stt : 0,
          fullname: data.fullname || '',
          weeks_pts: Array.isArray(data.weeks_pts) && data.weeks_pts.length === 35 ? data.weeks_pts : createDefaultWeeksPts(),
          weeks_good: Array.isArray(data.weeks_good) && data.weeks_good.length === 35 ? data.weeks_good : createDefaultWeeksText(),
          weeks_bad: Array.isArray(data.weeks_bad) && data.weeks_bad.length === 35 ? data.weeks_bad : createDefaultWeeksText(),
          group: data.group || 1,
          monitorTitle: data.monitorTitle || 'Thành viên',
          email: data.email,
        });
      });
      students.sort((a, b) => a.stt - b.stt);
      onUpdate(students);
    },
    (err) => {
      console.warn('Lỗi realtime Firestore class-list:', err);
      if (onError) onError(err);
    },
  );
}

/**
 * Thêm một học sinh mới vào Firestore collection "class-list"
 */
export async function addStudentToFirestore(payload: {
  fullname: string;
  stt?: number;
  group?: 1 | 2 | 3;
  monitorTitle?: string;
  email?: string;
}): Promise<ClassStudentDoc> {
  const classListCol = collection(db, 'class-list');

  let stt = payload.stt;
  if (typeof stt !== 'number') {
    const current = await getClassListFromFirestore();
    stt = current.length > 0 ? Math.max(...current.map((s) => s.stt)) + 1 : 1;
  }

  const docId = `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const studentRef = doc(classListCol, docId);

  const newDocData: Omit<ClassStudentDoc, 'id'> = {
    stt,
    fullname: payload.fullname.trim(),
    weeks_pts: createDefaultWeeksPts(),
    weeks_good: createDefaultWeeksText(),
    weeks_bad: createDefaultWeeksText(),
    group: payload.group ?? 1,
    monitorTitle: payload.monitorTitle ?? 'Thành viên',
    email: payload.email?.trim() || `hs${stt}@thcs-tranquoctoan.edu.vn`,
  };

  await setDoc(studentRef, newDocData);
  return { id: docId, ...newDocData };
}

/**
 * Cập nhật thông tin học sinh trong Firestore collection "class-list"
 */
export async function updateStudentInFirestore(
  studentId: string,
  data: Partial<ClassStudentDoc>,
): Promise<void> {
  const studentRef = doc(db, 'class-list', studentId);
  const updatePayload: Record<string, any> = {};

  if (typeof data.stt === 'number') updatePayload.stt = data.stt;
  if (data.fullname !== undefined) updatePayload.fullname = data.fullname.trim();
  if (data.weeks_pts !== undefined) updatePayload.weeks_pts = data.weeks_pts;
  if (data.weeks_good !== undefined) updatePayload.weeks_good = data.weeks_good;
  if (data.weeks_bad !== undefined) updatePayload.weeks_bad = data.weeks_bad;
  if (data.group !== undefined) updatePayload.group = data.group;
  if (data.monitorTitle !== undefined) updatePayload.monitorTitle = data.monitorTitle;
  if (data.email !== undefined) updatePayload.email = data.email.trim();

  await updateDoc(studentRef, updatePayload);
}

/**
 * Xóa học sinh khỏi Firestore collection "class-list"
 */
export async function deleteStudentFromFirestore(studentId: string): Promise<void> {
  const studentRef = doc(db, 'class-list', studentId);
  await deleteDoc(studentRef);
}

/**
 * Cập nhật điểm, ưu điểm và khuyết điểm tuần của học sinh vào Firestore collection "class-list"
 * @param studentId ID document của học sinh trong class-list
 * @param weekIndex Chỉ số tuần từ 0 đến 34 (ứng với Tuần 1 đến Tuần 35)
 * @param pts Điểm thi đua của tuần (int, hoặc -1 nếu chưa update)
 * @param good Nội dung tích cực/ưu điểm của tuần (string, hoặc "Not update yet")
 * @param bad Nội dung vi phạm/khuyết điểm của tuần (string, hoặc "Not update yet")
 */
export async function updateStudentWeeklyPointsAndNotes(
  studentId: string,
  weekIndex: number,
  pts: number,
  good: string,
  bad: string,
  studentNameFallback?: string,
): Promise<void> {
  if (weekIndex < 0 || weekIndex >= 35) return;
  const studentRef = doc(db, 'class-list', studentId);
  const snap = await getDoc(studentRef);

  let weeks_pts = createDefaultWeeksPts();
  let weeks_good = createDefaultWeeksText();
  let weeks_bad = createDefaultWeeksText();

  if (snap.exists()) {
    const data = snap.data();
    if (Array.isArray(data.weeks_pts) && data.weeks_pts.length === 35) {
      weeks_pts = [...data.weeks_pts];
    }
    if (Array.isArray(data.weeks_good) && data.weeks_good.length === 35) {
      weeks_good = [...data.weeks_good];
    }
    if (Array.isArray(data.weeks_bad) && data.weeks_bad.length === 35) {
      weeks_bad = [...data.weeks_bad];
    }
  }

  weeks_pts[weekIndex] = pts;
  weeks_good[weekIndex] = good.trim() || 'Not update yet';
  weeks_bad[weekIndex] = bad.trim() || 'Not update yet';

  if (snap.exists()) {
    await updateDoc(studentRef, {
      weeks_pts,
      weeks_good,
      weeks_bad,
    });
  } else {
    await setDoc(studentRef, {
      stt: 1,
      fullname: studentNameFallback || 'Học sinh',
      weeks_pts,
      weeks_good,
      weeks_bad,
    }, { merge: true });
  }
}

/**
 * Lấy toàn bộ tiêu chí từ Firestore collection "citeria"
 */
export async function getCriteriaFromFirestore(): Promise<ScoringCriterion[]> {
  const criteriaCol = collection(db, 'citeria');
  const snap = await getDocs(criteriaCol);
  const items: ScoringCriterion[] = [];
  snap.forEach((d) => {
    const data = d.data();
    items.push({
      id: d.id,
      name: data.name || '',
      type: data.type === 'bonus' ? 'bonus' : 'deduction',
      category: data.category || 'Ý thức học tập',
      points: typeof data.points === 'number' ? data.points : 1,
      description: data.description || '',
      isActive: typeof data.isActive === 'boolean' ? data.isActive : true,
    });
  });
  return items;
}

/**
 * Lắng nghe realtime các cập nhật tiêu chí từ Firestore collection "citeria"
 */
export function subscribeCriteriaFromFirestore(
  onUpdate: (criteria: ScoringCriterion[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const criteriaCol = collection(db, 'citeria');
  return onSnapshot(
    criteriaCol,
    (snap) => {
      const items: ScoringCriterion[] = [];
      snap.forEach((d) => {
        const data = d.data();
        items.push({
          id: d.id,
          name: data.name || '',
          type: data.type === 'bonus' ? 'bonus' : 'deduction',
          category: data.category || 'Ý thức học tập',
          points: typeof data.points === 'number' ? data.points : 1,
          description: data.description || '',
          isActive: typeof data.isActive === 'boolean' ? data.isActive : true,
        });
      });
      if (items.length > 0) {
        onUpdate(items);
      }
    },
    (err) => {
      console.warn('Realtime listener Firestore citeria:', err);
      if (onError) onError(err);
    },
  );
}

/**
 * Lưu hoặc cập nhật tiêu chí vào Firestore collection "citeria"
 */
export async function saveCriterionToFirestore(criterion: {
  id?: string;
  name: string;
  type: 'bonus' | 'deduction';
  category: any;
  points: number;
  description: string;
  isActive?: boolean;
}): Promise<string> {
  const criteriaCol = collection(db, 'citeria');
  const docId = criterion.id || `cr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const criterionRef = doc(criteriaCol, docId);

  await setDoc(
    criterionRef,
    {
      id: docId,
      name: criterion.name.trim(),
      type: criterion.type,
      category: criterion.category,
      points: Math.max(1, Math.round(criterion.points)),
      description: criterion.description.trim(),
      isActive: criterion.isActive !== undefined ? criterion.isActive : true,
    },
    { merge: true },
  );

  return docId;
}

/**
 * Thay đổi trạng thái bật/tắt của tiêu chí trong Firestore collection "citeria"
 */
export async function toggleCriterionActiveInFirestore(
  criterionId: string,
  isActive: boolean,
): Promise<void> {
  const criterionRef = doc(db, 'citeria', criterionId);
  await updateDoc(criterionRef, { isActive });
}

/**
 * Xóa tiêu chí khỏi Firestore collection "citeria"
 */
export async function deleteCriterionFromFirestore(criterionId: string): Promise<void> {
  const criterionRef = doc(db, 'citeria', criterionId);
  await deleteDoc(criterionRef);
}

/**
 * Lấy toàn bộ phiếu điểm từ Firestore collection "score-logs"
 */
export async function getScoreLogsFromFirestore(): Promise<ScoreLog[]> {
  const col = collection(db, 'score-logs');
  const snap = await getDocs(col);
  const logs: ScoreLog[] = [];
  snap.forEach((d) => {
    logs.push(d.data() as ScoreLog);
  });
  return logs;
}

/**
 * Lắng nghe realtime phiếu điểm từ Firestore collection "score-logs"
 */
export function subscribeScoreLogsFromFirestore(
  onUpdate: (logs: ScoreLog[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const col = collection(db, 'score-logs');
  return onSnapshot(
    col,
    (snap) => {
      const logs: ScoreLog[] = [];
      snap.forEach((d) => {
        logs.push(d.data() as ScoreLog);
      });
      logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onUpdate(logs);
    },
    (err) => {
      console.warn('Realtime listener Firestore score-logs:', err);
      if (onError) onError(err);
    },
  );
}

/**
 * Lưu hoặc cập nhật phiếu điểm vào Firestore collection "score-logs"
 */
export async function saveScoreLogToFirestore(log: ScoreLog): Promise<void> {
  const logRef = doc(db, 'score-logs', log.id);
  await setDoc(logRef, log, { merge: true });
}

/**
 * Xóa phiếu điểm khỏi Firestore collection "score-logs"
 */
export async function deleteScoreLogFromFirestore(logId: string): Promise<void> {
  const logRef = doc(db, 'score-logs', logId);
  await deleteDoc(logRef);
}

/**
 * Cập nhật trạng thái duyệt của phiếu điểm trong Firestore collection "score-logs"
 */
export async function reviewScoreLogInFirestore(
  logId: string,
  status: 'approved' | 'rejected',
  reviewedByName: string,
  rejectionReason?: string,
): Promise<void> {
  const logRef = doc(db, 'score-logs', logId);
  const updatePayload: Record<string, any> = {
    status,
    reviewedByName,
    reviewedAt: new Date().toISOString(),
  };
  if (rejectionReason !== undefined) {
    updatePayload.rejectionReason = rejectionReason;
  }
  await updateDoc(logRef, updatePayload);
}

/**
 * Lắng nghe realtime cài đặt lớp từ Firestore doc "settings/class-settings"
 */
export function subscribeSettingsFromFirestore(
  onUpdate: (settings: ClassroomSettings) => void,
): () => void {
  const settingsRef = doc(db, 'settings', 'class-settings');
  return onSnapshot(settingsRef, (snap) => {
    if (snap.exists()) {
      onUpdate(snap.data() as ClassroomSettings);
    }
  });
}

/**
 * Cập nhật cài đặt lớp lên Firestore doc "settings/class-settings"
 */
export async function saveSettingsToFirestore(settings: Partial<ClassroomSettings>): Promise<void> {
  const settingsRef = doc(db, 'settings', 'class-settings');
  await setDoc(settingsRef, settings, { merge: true });
}
