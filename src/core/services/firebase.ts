import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

export interface FirebaseConfigStub {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

// Mảng chứa thông tin cấu hình và các API key của Firebase trực tiếp trong code
export const FIREBASE_CONFIG_LIST: FirebaseConfigStub[] = [
  {
    apiKey: 'AIzaSyA3qhdrGvj5GaBQLEbBHuIoJ1kbZ8SgTOM',
    authDomain: 'quan-ly-ne-nep-thi-dua.firebaseapp.com',
    projectId: 'quan-ly-ne-nep-thi-dua',
    storageBucket: 'quan-ly-ne-nep-thi-dua.firebasestorage.app',
    messagingSenderId: '216829531662',
    appId: '1:216829531662:web:3838dbf01dbfb78454ce5f',
  },
];

// Lấy cấu hình trực tiếp từ phần tử mảng có sẵn trong code (không nhập từ .env.local)
export const firebaseConfig: FirebaseConfigStub = FIREBASE_CONFIG_LIST[0];

export const IS_FIREBASE_ENABLED = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId,
);

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);
