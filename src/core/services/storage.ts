import { createSeedDataset } from '../constants/seedData';
import type { ClassroomDataset } from '../types/domain';

const SESSION_STORAGE_KEY = 'class_conduct_session_user_id_v2';

// Dọn sạch toàn bộ dữ liệu localStorage cũ nếu còn tồn tại
try {
  if (typeof window !== 'undefined' && window.localStorage) {
    const keysToRemove = [
      'class_conduct_dataset_v5',
      'class_conduct_dataset_v4',
      'class_conduct_dataset_v3',
      'class_conduct_dataset_v2',
      'class_conduct_dataset_v1',
      'class_conduct_dataset',
      'class_conduct_session_user_id_v1',
    ];
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  }
} catch {
  // Bỏ qua lỗi sandbox
}

export interface ClassroomStorageAdapter {
  loadDataset: () => ClassroomDataset;
  saveDataset: (dataset: ClassroomDataset) => void;
  resetDataset: () => ClassroomDataset;
  loadSessionUserId: () => string | null;
  saveSessionUserId: (userId: string | null) => void;
}

/**
 * Toàn bộ dữ liệu lớp học hiện được lưu trữ trực tiếp trên Firestore (Firebase).
 * Cơ chế lưu trữ dữ liệu vào localStorage đã bị xóa hoàn toàn.
 * Bộ nhớ phiên (sessionStorage) chỉ giữ ID tài khoản hiện tại cho phiên duyệt web.
 */
export const storageService: ClassroomStorageAdapter = {
  loadDataset(): ClassroomDataset {
    // Trả về cấu trúc mặc định trong bộ nhớ RAM, dữ liệu thật được đồng bộ realtime từ Firestore
    return createSeedDataset();
  },

  saveDataset(_dataset: ClassroomDataset): void {
    // ĐÃ XÓA: Không còn lưu dữ liệu vào localStorage nữa. Toàn bộ lưu trên Firestore.
  },

  resetDataset(): ClassroomDataset {
    return createSeedDataset();
  },

  loadSessionUserId(): string | null {
    try {
      return window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
      return null;
    }
  },

  saveSessionUserId(userId: string | null): void {
    try {
      if (userId) {
        window.sessionStorage.setItem(SESSION_STORAGE_KEY, userId);
      } else {
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Bỏ qua lỗi
    }
  },
};

