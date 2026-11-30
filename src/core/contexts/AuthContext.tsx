import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import { storageService } from '../services/storage';
import { authenticateWithFirestore } from '../services/firestoreClassroomService';
import type { UserAccount } from '../types/domain';

export interface LoginResult {
  success: boolean;
  error?: string;
  user?: UserAccount;
}

export interface AuthContextValue {
  currentUser: UserAccount | null;
  availableAccounts: UserAccount[];
  loginWithCredentials: (username: string, password: string) => Promise<LoginResult>;
  loginAsAccountId: (accountId: string) => LoginResult;
  logout: () => void;
  refreshAccounts: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [accounts, setAccounts] = useState<UserAccount[]>(() => storageService.loadDataset().accounts);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    const savedId = storageService.loadSessionUserId();
    if (!savedId) return null;
    const dataset = storageService.loadDataset();
    return dataset.accounts.find((acc) => acc.id === savedId) ?? null;
  });

  const refreshAccounts = useCallback(() => {
    const latest = storageService.loadDataset().accounts;
    setAccounts(latest);
    setCurrentUser((prev) => {
      if (!prev) return null;
      return latest.find((acc) => acc.id === prev.id) ?? null;
    });
  }, []);

  const loginWithCredentials = useCallback(
    async (usernameInput: string, passwordInput: string): Promise<LoginResult> => {
      const authRes = await authenticateWithFirestore(usernameInput, passwordInput);
      if (!authRes.success || !authRes.user) {
        return {
          success: false,
          error: authRes.error ?? 'Sai tài khoản hoặc mật khẩu',
        };
      }

      const matched = authRes.user;
      storageService.saveSessionUserId(matched.id);

      // Cập nhật tài khoản vào state để duy trì session
      setAccounts((prev) => {
        const exists = prev.some((acc) => acc.id === matched.id);
        return exists ? prev.map((acc) => (acc.id === matched.id ? matched : acc)) : [...prev, matched];
      });

      setCurrentUser(matched);
      return { success: true, user: matched };
    },
    [],
  );

  const loginAsAccountId = useCallback((accountId: string): LoginResult => {
    const dataset = storageService.loadDataset();
    setAccounts(dataset.accounts);
    const matched = dataset.accounts.find((acc) => acc.id === accountId);

    if (!matched) {
      return { success: false, error: 'Không tìm thấy tài khoản này.' };
    }

    storageService.saveSessionUserId(matched.id);
    setCurrentUser(matched);
    return { success: true, user: matched };
  }, []);

  const logout = useCallback(() => {
    storageService.saveSessionUserId(null);
    setCurrentUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      currentUser,
      availableAccounts: accounts,
      loginWithCredentials,
      loginAsAccountId,
      logout,
      refreshAccounts,
    }),
    [accounts, currentUser, loginAsAccountId, loginWithCredentials, logout, refreshAccounts],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
