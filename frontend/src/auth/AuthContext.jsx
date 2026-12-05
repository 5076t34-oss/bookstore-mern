import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, configureAuth } from '../api.js';

const STORAGE_KEY = 'bookstore.token';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEY));
  const [user, setUser] = useState(null);
  // 'checking' while we verify a saved token on page load, so protected pages don't flash a redirect
  const [status, setStatus] = useState(() => (localStorage.getItem(STORAGE_KEY) ? 'checking' : 'ready'));

  const tokenRef = useRef(token);
  tokenRef.current = token;

  const saveSession = useCallback(({ token: t, user: u }) => {
    localStorage.setItem(STORAGE_KEY, t);
    setToken(t);
    setUser(u);
    setStatus('ready');
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setToken(null);
    setUser(null);
    setStatus('ready');
  }, []);

  // Let api.js attach the token and react to expired sessions
  useEffect(() => {
    configureAuth({ tokenGetter: () => tokenRef.current, unauthorizedHandler: logout });
  }, [logout]);

  // On page load, ask the server who the saved token belongs to (it may have expired)
  useEffect(() => {
    if (!token || user) return;
    const controller = new AbortController();
    api
      .me(controller.signal)
      .then((u) => { setUser(u); setStatus('ready'); })
      .catch((err) => { if (err.name !== 'AbortError') logout(); });
    return () => controller.abort();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo(
    () => ({
      user,
      status,
      isAdmin: user?.role === 'admin',
      login: async (email, password) => saveSession(await api.login({ email, password })),
      register: async (name, email, password) => saveSession(await api.register({ name, email, password })),
      logout,
    }),
    [user, status, saveSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
