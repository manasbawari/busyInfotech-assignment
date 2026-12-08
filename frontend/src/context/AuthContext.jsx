import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { API_ROUTES } from '../api/routes.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('pf_token'));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('pf_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('pf_token')));
  const [alertCount, setAlertCount] = useState(0);
  const alertsInFlightRef = useRef(false);

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem('pf_token', nextToken);
    localStorage.setItem('pf_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('pf_token');
    localStorage.removeItem('pf_user');
    setToken(null);
    setUser(null);
    setAlertCount(0);
  }, []);

  const refreshAlerts = useCallback(async () => {
    const activeToken = localStorage.getItem('pf_token');
    if (!activeToken || alertsInFlightRef.current) return;
    alertsInFlightRef.current = true;
    try {
      const res = await apiRequest(API_ROUTES.dashboard.alerts);
      setAlertCount(res.count || 0);
    } catch {
      // Ignore transient alert fetch errors
    } finally {
      alertsInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    async function hydrate() {
      try {
        const [{ user: freshUser }, alertsRes] = await Promise.all([
          apiRequest(API_ROUTES.auth.me, { token, signal: controller.signal }),
          apiRequest(API_ROUTES.dashboard.alerts, { token, signal: controller.signal }),
        ]);
        localStorage.setItem('pf_user', JSON.stringify(freshUser));
        setUser(freshUser);
        setAlertCount(alertsRes.count || 0);
      } catch (err) {
        if (err.name !== 'AbortError') logout();
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    hydrate();
    return () => controller.abort();
  }, [token, logout]);

  const login = useCallback(async (credentials) => {
    const data = await apiRequest(API_ROUTES.auth.login, { method: 'POST', body: credentials });
    persistSession(data.token, data.user);
    return data.user;
  }, [persistSession]);

  const register = useCallback(async (payload) => {
    const data = await apiRequest(API_ROUTES.auth.register, { method: 'POST', body: payload });
    persistSession(data.token, data.user);
    return data.user;
  }, [persistSession]);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        alertCount,
        login,
        register,
        logout,
        refreshAlerts,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
