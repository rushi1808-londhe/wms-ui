import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useToast } from '../../components/common/Toast';
import { refreshSession, setHttpHandlers, tokenStore } from '../../services/http';
import type { UserDetail } from '../../types/api';
import * as authApi from './authApi';

type Status = 'booting' | 'signed-out' | 'signed-in';

interface AuthValue {
  status: Status;
  user: UserDetail | null;
  /** UI visibility only. The backend re-checks every request. */
  can: (permission: string) => boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const notify = useToast();
  const [status, setStatus] = useState<Status>('booting');
  const [user, setUser] = useState<UserDetail | null>(null);

  const signOutLocally = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStatus('signed-out');
  }, []);

  const refreshUser = useCallback(async () => {
    setUser(await authApi.fetchMe());
    setStatus('signed-in');
  }, []);

  useEffect(() => {
    setHttpHandlers({
      onUnauthorized: () => {
        signOutLocally();
        notify('error', 'Your session has ended. Please sign in again.');
      },
      onForbidden: (message) => notify('error', message),
    });
  }, [notify, signOutLocally]);

  // Restore a session after a page reload from the refresh token kept for this tab.
  useEffect(() => {
    (async () => {
      if (await refreshSession()) {
        try { await refreshUser(); return; } catch { /* fall through to signed out */ }
      }
      signOutLocally();
    })();
  }, [refreshUser, signOutLocally]);

  const value = useMemo<AuthValue>(() => {
    const granted = new Set(user?.permissions.map((p) => p.code));
    return {
      status,
      user,
      can: (permission) => granted.has(permission),
      login: async (username, password) => {
        await authApi.login(username, password);
        await refreshUser();
      },
      logout: async () => {
        try { await authApi.logout(); } finally { signOutLocally(); }
      },
      refreshUser,
    };
  }, [status, user, refreshUser, signOutLocally]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
