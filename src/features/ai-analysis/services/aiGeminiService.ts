import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../../../core/services/firebase';
import { getClassListFromFirestore } from '../../../core/services/firestoreClassroomService';
import { getWeekIndex, getWeekLabel } from '../../../core/utils/dateWeek';
import type { ClassroomDataset } from '../../../core/types/domain';
import type {
  AiAnalysisRecord,
  AiRequestError,
  AiWeeklyInputPayload,
  AiWeeklyInputStudent,
} from '../types';
import { getApiKeysFromFirestore } from './apiKeyService';

const AI_ANALYSIS_COLLECTION = 'ai-weekly-analysis';

export function maskApiKey(key: string): string {
  if (!key) return '';
  if (key.length <= 8) return '••••••••';
  return `${key.slice(0, 6)}••••••••${key.slice(-4)}`;
}

/**
 * Lấy dữ liệu phân tích đã lưu của tuần từ Firestore (nếu có).
 */
export async function getWeeklyAnalysisFromFirestore(
  weekId: string,
): Promise<AiAnalysisRecord | null> {
  try {
    const docRef = doc(db, AI_ANALYSIS_COLLECTION, `analysis_${weekId}`);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!data.isSuccess) return null;

    return {
      id: snap.id,
      weekId: data.weekId,
      weekLabel: data.weekLabel,
      analyzedAt: data.analyzedAt,
      analyzedBy: data.analyzedBy || 'Giáo viên chủ nhiệm',
      keyUsedMasked: data.keyUsedMasked || '••••••••',
      inputJson: data.inputJson || '{}',
      content: data.content || '',
      isSuccess: Boolean(data.isSuccess),
    };
  } catch (err) {
    console.error('Lỗi khi đọc kết quả phân tích tuần:', err);
    return null;
  }
}

/**
 * Lắng nghe realtime kết quả phân tích tuần.
 */
export function subscribeWeeklyAnalysisFromFirestore(
  weekId: string,
  onUpdate: (record: AiAnalysisRecord | null) => void,
): () => void {
  const docRef = doc(db, AI_ANALYSIS_COLLECTION, `analysis_${weekId}`);
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      const data = snap.data();
      if (!data.isSuccess) {
        onUpdate(null);
        return;
      }
      onUpdate({
        id: snap.id,
        weekId: data.weekId,
        weekLabel: data.weekLabel,
        analyzedAt: data.analyzedAt,
        analyzedBy: data.analyzedBy || 'Giáo viên chủ nhiệm',
        keyUsedMasked: data.keyUsedMasked || '••••••••',
        inputJson: data.inputJson || '{}',
        content: data.content || '',
        isSuccess: Boolean(data.isSuccess),
      });
    },
    (err) => {
      console.warn('Realtime listener ai-weekly-analysis:', err);
      onUpdate(null);
    },
  );
}

/**
 * Chuẩn bị payload dạng JSON chứa đầy đủ thông tin điểm số, việc tốt và lỗi vi phạm tuần của từng học sinh để gửi cho AI.
 */
export async function prepareWeeklyDataPayload(
  weekId: string,
  dataset: ClassroomDataset,
): Promise<AiWeeklyInputPayload> {
  const weekIndex = getWeekIndex(weekId);
  const weekLabel = getWeekLabel(weekId);
  const baseScore = dataset?.settings?.baseWeeklyScore || 100;

  // Lấy danh sách lớp trực tiếp từ Firestore class-list để có dữ liệu chính xác nhất
  let classList: any[] = [];
  try {
    classList = await getClassListFromFirestore();
  } catch (err) {
    console.warn('Lỗi đọc class-list:', err);
  }

  // Fallback nếu classList từ Firestore rỗng
  if (!classList || classList.length === 0) {
    classList = (dataset?.students || []).map((s, idx) => ({
      id: s.id,
      stt: idx + 1,
      fullname: s.fullName,
      group: s.group || 1,
      monitorTitle: s.monitorTitle || 'Thành viên',
      weeks_pts: [],
      weeks_good: [],
      weeks_bad: [],
    }));
  }

  // Lấy các log ghi nhận điểm trong tuần tương ứng (không tính bị từ chối)
  const weekLogs = (dataset?.scoreLogs || []).filter(
    (log) => log.weekId === weekId && log.status !== 'rejected',
  );

  const studentsPayload: AiWeeklyInputStudent[] = classList.map((st) => {
    const studentLogs = weekLogs.filter((l) => l.studentId === st.id);
    const bonusLogs = studentLogs.filter((l) => l.type === 'bonus');
    const deductLogs = studentLogs.filter((l) => l.type === 'deduction');

    // Xác định điểm tuần
    let score = baseScore;
    if (Array.isArray(st.weeks_pts) && st.weeks_pts[weekIndex] !== -1) {
      score = st.weeks_pts[weekIndex];
    } else {
      const bonus = bonusLogs.reduce((acc, l) => acc + l.points, 0);
      const deduct = deductLogs.reduce((acc, l) => acc + l.points, 0);
      score = baseScore + bonus - deduct;
    }

    // Xác định việc tốt (positive_actions)
    let goodStr = 'Không có ghi nhận';
    if (Array.isArray(st.weeks_good) && st.weeks_good[weekIndex] && st.weeks_good[weekIndex] !== 'Not update yet') {
      goodStr = st.weeks_good[weekIndex];
    } else if (bonusLogs.length > 0) {
      goodStr = bonusLogs.map((l) => `${l.criterionNameSnapshot || l.note} (+${l.points}đ)`).join('; ');
    }

    // Xác định lỗi vi phạm (violations)
    let badStr = 'Không vi phạm';
    if (Array.isArray(st.weeks_bad) && st.weeks_bad[weekIndex] && st.weeks_bad[weekIndex] !== 'Not update yet') {
      badStr = st.weeks_bad[weekIndex];
    } else if (deductLogs.length > 0) {
      badStr = deductLogs.map((l) => `${l.criterionNameSnapshot || l.note} (-${l.points}đ)`).join('; ');
    }

    return {
      stt: st.stt,
      fullname: st.fullname,
      group: st.group || 1,
      role: st.monitorTitle || 'Thành viên',
      weekly_score: score,
      positive_actions: goodStr,
      violations: badStr,
    };
  });

  return {
    class_name: dataset.settings.className || 'Lớp 7/7',
    homeroom_teacher: dataset.settings.homeroomTeacherName || 'Giáo viên chủ nhiệm',
    school_year: dataset.settings.schoolYear || '2026-2027',
    week_id: weekId,
    week_label: weekLabel,
    base_weekly_score: baseScore,
    total_students: studentsPayload.length,
    students: studentsPayload,
    recorded_incidents_count: weekLogs.length,
  };
}

/**
 * Thực hiện gọi Gemini REST API với cơ chế xử lý lỗi chuẩn xác và trả về nhận xét sư phạm.
 */
async function callGeminiApi(apiKey: string, promptText: string): Promise<string> {
  const models = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-2.0-flash'];
  let lastError: AiRequestError | null = null;

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey.trim()}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: promptText }],
            },
          ],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 8192,
          },
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text;
      }

      const status = response.status;
      let errorDetail = '';
      try {
        const errJson = await response.json();
        errorDetail = errJson.error?.message || response.statusText;
      } catch {
        errorDetail = response.statusText;
      }

      // Xử lý các mã lỗi cụ thể
      let statusText = `Lỗi ${status}`;
      let message = errorDetail;

      if (status === 429) {
        statusText = 'Lỗi 429: Quá giới hạn truy vấn (Rate limit / Quota exceeded)';
        message = `Hạn mức API Key đã hết hoặc tần suất gửi yêu cầu quá nhanh (${errorDetail}).`;
      } else if (status === 503) {
        statusText = 'Lỗi 503: Dịch vụ AI tạm thời gián đoạn (Service Unavailable)';
        message = `Máy chủ AI Google đang quá tải hoặc tạm thời bảo trì (${errorDetail}).`;
      } else if (status === 404) {
        // Nếu là lỗi 404 do model, tiếp tục thử model fallback tiếp theo
        if (model !== models[models.length - 1]) {
          continue;
        }
        statusText = 'Lỗi 404: Không tìm thấy model hoặc endpoint (Not Found)';
        message = `Model AI hoặc địa chỉ API không tồn tại (${errorDetail}).`;
      } else if (status === 400) {
        statusText = 'Lỗi 400: Yêu cầu không hợp lệ (Bad Request)';
        message = `API Key không chính xác hoặc dữ liệu gửi không hợp lệ (${errorDetail}).`;
      } else if (status === 403) {
        statusText = 'Lỗi 403: Không có quyền truy cập (Permission Denied)';
        message = `API Key bị từ chối hoặc chưa kích hoạt quyền sử dụng Gemini API (${errorDetail}).`;
      }

      lastError = {
        status,
        statusText,
        message,
        advice: 'Bạn hãy thử thêm API và đẩy độ ưu tiên của API Key đó lên số 1.',
      };

      // Đối với 429, 503, 400, 403 thì ném lỗi ngay
      if (status !== 404) {
        throw lastError;
      }
    } catch (fetchErr: any) {
      if (fetchErr.advice) {
        throw fetchErr;
      }
      throw {
        statusText: 'Lỗi kết nối mạng hoặc CORS',
        message: fetchErr.message || 'Không thể gửi yêu cầu đến máy chủ AI.',
        advice: 'Bạn hãy thử thêm API và đẩy độ ưu tiên của API Key đó lên số 1.',
      } as AiRequestError;
    }
  }

  if (lastError) {
    throw lastError;
  }

  throw {
    statusText: 'Lỗi không xác định',
    message: 'Không nhận được kết quả từ AI.',
    advice: 'Bạn hãy thử thêm API và đẩy độ ưu tiên của API Key đó lên số 1.',
  } as AiRequestError;
}

/**
 * Thực hiện toàn bộ quy trình Phân tích AI tuần cho GVCN:
 * 1. Kiểm tra tuần đã được phân tích chưa (mỗi tuần tối đa 1 lần phân tích thành công).
 * 2. Lấy API Key có độ ưu tiên cao nhất (#1) từ Firestore "API-Key-List".
 * 3. Chuẩn bị dữ liệu JSON nề nếp thi đua của học sinh trong tuần.
 * 4. Gửi yêu cầu phân tích tới AI.
 * 5. Lưu kết quả thành công vào Firestore và trả về bản ghi.
 */
export async function executeWeeklyAiAnalysis(
  weekId: string,
  dataset: ClassroomDataset,
  teacherName: string,
): Promise<AiAnalysisRecord> {
  // 1. Kiểm tra nếu tuần này đã phân tích thành công rồi
  const existing = await getWeeklyAnalysisFromFirestore(weekId);
  if (existing && existing.isSuccess) {
    return existing;
  }

  // 2. Lấy API Key từ collection "API-Key-List"
  const apiKeys = await getApiKeysFromFirestore();
  if (apiKeys.length === 0) {
    throw {
      statusText: 'Chưa có API Key nào trong hệ thống',
      message: 'Hệ thống chưa tìm thấy API Key nào trong collection "API-Key-List".',
      advice: 'Bạn hãy thử thêm API và đẩy độ ưu tiên của API Key đó lên số 1.',
    } as AiRequestError;
  }

  // Chọn key có priority nhỏ nhất (ưu tiên số 1)
  const activeKeyItem = apiKeys[0];
  if (!activeKeyItem.key) {
    throw {
      statusText: 'API Key trống',
      message: 'API Key đang được ưu tiên không có nội dung hợp lệ.',
      advice: 'Bạn hãy thử thêm API và đẩy độ ưu tiên của API Key đó lên số 1.',
    } as AiRequestError;
  }

  // 3. Chuẩn bị payload JSON
  const payload = await prepareWeeklyDataPayload(weekId, dataset);
  const payloadJsonString = JSON.stringify(payload, null, 2);

  // Xây dựng Prompt cho AI
  const prompt = `
Bạn là một chuyên gia giáo dục và cố vấn sư phạm giàu kinh nghiệm hỗ trợ Giáo viên chủ nhiệm (GVCN) trường THCS Trần Quốc Toản.
Dưới đây là bảng dữ liệu kết quả thi đua và nề nếp của học sinh lớp ${payload.class_name} trong ${payload.week_label} (Năm học ${payload.school_year}) được định dạng dưới dạng JSON:

\`\`\`json
${payloadJsonString}
\`\`\`

Dựa trên dữ liệu JSON chi tiết ở trên (bao gồm điểm số thi đua, các việc tốt/tích cực đã làm, và các lỗi vi phạm cụ thể của từng học sinh), hãy phân tích và viết một bản Báo cáo Nhận xét Thi đua Tuần cho GVCN với các mục rõ ràng sau:

## 🏆 1. HỌC SINH CẦN TUYÊN DƯƠNG
- Nêu rõ họ tên, số thứ tự, tổ và vai trò của các bạn học sinh có thành tích xuất sắc, đạt điểm thi đua cao nhất lớp hoặc có nhiều hành động tích cực, đóng góp nổi bật trong tuần.
- Nêu cụ thể lý do tuyên dương (các việc tốt đã làm, thái độ học tập, tinh thần trách nhiệm).

## ⚠️ 2. HỌC SINH CẦN NHẮC NHỞ & CẢI THIỆN
- Nêu rõ họ tên, số thứ tự, tổ và vai trò của các bạn học sinh có điểm số thi đua thấp, có nhiều lỗi vi phạm hoặc sa sút phong độ.
- Phân tích nguyên nhân và đề xuất phương pháp nhắc nhở khéo léo, mang tính động viên và giáo dục tích cực.

## 🔍 3. TỔNG HỢP CÁC LỖI VI PHẠM CẦN GẶP & LƯU Ý
- Thống kê các nhóm lỗi vi phạm thường gặp nhất trong tuần này (ví dụ: vi phạm giờ giấc, bài tập, đồng phục, tác phong, trật tự...).
- Danh sách những học sinh vi phạm lặp lại hoặc lỗi nghiêm trọng mà GVCN cần gặp riêng trong giờ sinh hoạt hoặc liên hệ trao đổi cùng phụ huynh.

## 💡 4. ĐỀ XUẤT KẾ HOẠCH & ĐỊNH HƯỚNG CHO GVCN TUẦN TỚI
- Gợi ý chủ đề và nội dung trọng tâm cho tiết Sinh hoạt lớp cuối tuần.
- Các biện pháp thi đua giữa các tổ để khích lệ tinh thần tập thể trong tuần tiếp theo.

LƯU Ý ĐẶC BIỆT QUAN TRỌNG:
- Hãy xuất ra TOÀN BỘ KẾT QUẢ ĐẦY ĐỦ VÀ CHI TIẾT, tuyệt đối KHÔNG GIỚI HẠN KÝ TỰ, KHÔNG tóm tắt ngắn ngủi, KHÔNG bỏ sót học sinh nào cần lưu ý.
- Trình bày mạch lạc, cấu trúc rõ ràng với bullet point gạch đầu dòng (-), văn phong sư phạm chuẩn mực, xây dựng và truyền cảm hứng.
`;

  // 4. Gọi AI
  const aiContent = await callGeminiApi(activeKeyItem.key, prompt);

  // 5. Lưu kết quả thành công vào Firestore collection "ai-weekly-analysis"
  const record: AiAnalysisRecord = {
    id: `analysis_${weekId}`,
    weekId,
    weekLabel: payload.week_label,
    analyzedAt: new Date().toISOString(),
    analyzedBy: teacherName || dataset.settings.homeroomTeacherName || 'Giáo viên chủ nhiệm',
    keyUsedMasked: maskApiKey(activeKeyItem.key),
    inputJson: payloadJsonString,
    content: aiContent,
    isSuccess: true,
  };

  const docRef = doc(db, AI_ANALYSIS_COLLECTION, record.id);
  await setDoc(docRef, record);

  return record;
}
