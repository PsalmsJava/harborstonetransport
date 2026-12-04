import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setCsrfToken } from '../lib/api';
import type { AuthUser } from '../types/domain';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshMe: () => Promise<void>;
  login: (payload: {
    email: string;
    password: string;
    totpCode?: string;
  }) => Promise<{ requiresTotp?: boolean; user?: AuthUser }>;
  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    companyName?: string;
    password: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: AuthUser | null; csrfToken: string | null }>(
        '/api/auth/me'
      );
      setUser(data.user);
      setCsrfToken(data.csrfToken);
    } catch {
      setUser(null);
      setCsrfToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const login = useCallback(
    async (payload: { email: string; password: string; totpCode?: string }) => {
      const res = await apiRequest<{
        requiresTotp?: boolean;
        user?: AuthUser;
        csrfToken?: string;
      }>('/api/auth/login', {
        method: 'POST',
        json: payload
      });

      if (res.requiresTotp) {
        return { requiresTotp: true };
      }

      if (res.user && res.csrfToken) {
        setUser(res.user);
        setCsrfToken(res.csrfToken);
      }
      return { user: res.user };
    },
    []
  );

  const register = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      companyName?: string;
      password: string;
    }) => {
      const res = await apiRequest<{ user: AuthUser; csrfToken: string }>('/api/auth/register', {
        method: 'POST',
        json: payload
      });
      setUser(res.user);
      setCsrfToken(res.csrfToken);
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setCsrfToken(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refreshMe, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
