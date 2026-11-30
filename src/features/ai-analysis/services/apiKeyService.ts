import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../../../core/services/firebase';
import type { ApiKeyItem } from '../types';

const API_KEY_COLLECTION = 'API-Key-List';

/**
 * Lấy danh sách API Key từ Firestore collection "API-Key-List", sắp xếp theo độ ưu tiên tăng dần (1 là ưu tiên cao nhất).
 */
export async function getApiKeysFromFirestore(): Promise<ApiKeyItem[]> {
  try {
    const colRef = collection(db, API_KEY_COLLECTION);
    const snap = await getDocs(colRef);
    const items: ApiKeyItem[] = [];

    snap.forEach((d) => {
      const data = d.data();
      items.push({
        id: d.id,
        key: data.key || '',
        name: data.name || 'API Key',
        priority: typeof data.priority === 'number' ? data.priority : 999,
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt,
      });
    });

    return items.sort((a, b) => a.priority - b.priority);
  } catch (err) {
    console.error('Lỗi lấy danh sách API Key từ Firestore:', err);
    return [];
  }
}

/**
 * Lắng nghe realtime danh sách API Key từ Firestore collection "API-Key-List".
 */
export function subscribeApiKeysFromFirestore(
  onUpdate: (keys: ApiKeyItem[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const colRef = collection(db, API_KEY_COLLECTION);
  return onSnapshot(
    colRef,
    (snap) => {
      const items: ApiKeyItem[] = [];
      snap.forEach((d) => {
        const data = d.data();
        items.push({
          id: d.id,
          key: data.key || '',
          name: data.name || 'API Key',
          priority: typeof data.priority === 'number' ? data.priority : 999,
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt,
        });
      });
      items.sort((a, b) => a.priority - b.priority);
      onUpdate(items);
    },
    (err) => {
      console.warn('Realtime listener API-Key-List:', err);
      onError?.(err);
    },
  );
}

/**
 * Thêm mới một API Key vào Firestore collection "API-Key-List".
 */
export async function addApiKeyToFirestore(payload: {
  key: string;
  name?: string;
  priority?: number;
}): Promise<void> {
  const colRef = collection(db, API_KEY_COLLECTION);
  const existing = await getApiKeysFromFirestore();

  // Xác định độ ưu tiên: nếu truyền priority thì dùng, còn không thì tự tăng hoặc mặc định là 1 nếu danh sách rỗng
  let priority = payload.priority;
  if (typeof priority !== 'number' || priority < 1) {
    priority = existing.length > 0 ? Math.max(...existing.map((k) => k.priority)) + 1 : 1;
  }

  // Nếu người dùng chọn priority = 1, dịch chuyển các key khác xuống
  if (priority === 1 && existing.length > 0) {
    for (const item of existing) {
      const ref = doc(db, API_KEY_COLLECTION, item.id);
      await updateDoc(ref, { priority: item.priority + 1 });
    }
  }

  const newDocRef = doc(colRef);
  await setDoc(newDocRef, {
    key: payload.key.trim(),
    name: payload.name?.trim() || `API Key #${existing.length + 1}`,
    priority,
    createdAt: new Date().toISOString(),
  });
}

/**
 * Xóa một API Key khỏi Firestore collection "API-Key-List".
 */
export async function deleteApiKeyFromFirestore(id: string): Promise<void> {
  const docRef = doc(db, API_KEY_COLLECTION, id);
  await deleteDoc(docRef);
}

/**
 * Cập nhật độ ưu tiên của một API Key.
 */
export async function updateApiKeyPriorityInFirestore(
  id: string,
  newPriority: number,
): Promise<void> {
  const docRef = doc(db, API_KEY_COLLECTION, id);
  await updateDoc(docRef, {
    priority: Math.max(1, newPriority),
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Đẩy một API Key lên độ ưu tiên số 1 (Priority = 1) và tự động xếp lại các key còn lại.
 */
export async function setApiKeyTopPriority(id: string): Promise<void> {
  const existing = await getApiKeysFromFirestore();
  const target = existing.find((k) => k.id === id);
  if (!target) return;

  // Lọc danh sách còn lại
  const others = existing.filter((k) => k.id !== id);

  // Cập nhật target thành priority 1
  const targetRef = doc(db, API_KEY_COLLECTION, target.id);
  await updateDoc(targetRef, {
    priority: 1,
    updatedAt: new Date().toISOString(),
  });

  // Cập nhật các key còn lại tăng dần từ 2 trở đi
  let nextPriority = 2;
  for (const item of others) {
    const ref = doc(db, API_KEY_COLLECTION, item.id);
    await updateDoc(ref, {
      priority: nextPriority++,
      updatedAt: new Date().toISOString(),
    });
  }
}
