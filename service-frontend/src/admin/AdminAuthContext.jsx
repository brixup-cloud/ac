import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminAuthContext } from './adminAuthStore';
import {
  ADMIN_TOKEN_KEY,
  ADMIN_USER_KEY,
  adminAuthApi,
  clearAdminStorage,
  registerUnauthorizedHandler,
} from './api';

function readStoredAuth() {
  if (typeof window === 'undefined') return { token: null, user: null };
  try {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    const rawUser = localStorage.getItem(ADMIN_USER_KEY);
    const user = rawUser ? JSON.parse(rawUser) : null;
    if (!token) return { token: null, user: null };
    if (user && user.role && user.role !== 'admin') {
      clearAdminStorage();
      return { token: null, user: null };
    }
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
}

export function AdminAuthProvider({ children }) {
  const [auth, setAuth] = useState(() => readStoredAuth());

  const logout = useCallback(() => {
    clearAdminStorage();
    setAuth({ token: null, user: null });
  }, []);

  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      setAuth({ token: null, user: null });
    });
  }, []);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === ADMIN_TOKEN_KEY || e.key === ADMIN_USER_KEY) {
        setAuth(readStoredAuth());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = useCallback(async ({ phone, password }) => {
    const data = await adminAuthApi.login({ phone, password });
    const role = data?.user?.role;
    if (role !== 'admin') {
      clearAdminStorage();
      setAuth({ token: null, user: null });
      const err = new Error('This login is for staff only');
      err.isStaffOnly = true;
      throw err;
    }

    if (!data?.token) {
      throw new Error('Authentication token missing in response');
    }

    localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
    localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(data.user));
    setAuth({ token: data.token, user: data.user });
    return data.user;
  }, []);

  const value = useMemo(
    () => ({
      token: auth.token,
      user: auth.user,
      isAuthenticated: Boolean(auth.token) && (!auth.user || auth.user.role === 'admin'),
      login,
      logout,
    }),
    [auth, login, logout]
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}
