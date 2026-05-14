// AuthContext.jsx — Dual session state: devUser (developer) + sdkUser (AppUser).
// On mount, restores both sessions from localStorage via their respective /me/ endpoints.
// Listens for auth:logout event dispatched by client.js when token refresh fails.

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { devMe, sdkMe } from '../api/auth';
import { getUserRole } from '../api/roles';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [devUser,  setDevUser]  = useState(null);
  const [sdkUser,  setSdkUser]  = useState(null);
  const [sdkRole,  setSdkRole]  = useState(null); // 'reviewer' | 'submitter' | null
  const [loading,  setLoading]  = useState(true);

  // Derived values — computed from state, no extra useState needed
  const activeMode  = devUser ? 'dev' : sdkUser ? 'sdk' : null;
  const isAdmin     = !!devUser;
  const isReviewer  = sdkRole === 'reviewer';
  // Any logged-in AppUser without an explicit role is treated as a submitter
  const isSubmitter = sdkRole === 'submitter' || (!!sdkUser && sdkRole !== 'reviewer');

  // ── Session restoration ──────────────────────────────────────────────────────
  useEffect(() => {
    async function restore() {
      const hasDev = !!localStorage.getItem('dev_access');
      const hasSdk = !!localStorage.getItem('sdk_access');

      await Promise.allSettled([
        hasDev
          ? devMe()
              .then(({ data }) => setDevUser(data))
              .catch(() => {
                localStorage.removeItem('dev_access');
                localStorage.removeItem('dev_refresh');
              })
          : Promise.resolve(),

        hasSdk
          ? sdkMe()
              .then(async ({ data }) => {
                setSdkUser(data);
                const role = await getUserRole(data.id).catch(() => null);
                setSdkRole(role);
              })
              .catch(() => {
                localStorage.removeItem('sdk_access');
                localStorage.removeItem('sdk_refresh');
              })
          : Promise.resolve(),
      ]);

      setLoading(false);
    }
    restore();
  }, []);

  // ── Force-logout listener (triggered by client.js on refresh failure) ────────
  useEffect(() => {
    const handler = () => {
      setDevUser(null);
      setSdkUser(null);
      setSdkRole(null);
    };
    window.addEventListener('auth:logout', handler);
    return () => window.removeEventListener('auth:logout', handler);
  }, []);

  // ── Auth methods ─────────────────────────────────────────────────────────────

  const loginDev = useCallback((access, refresh, user) => {
    localStorage.setItem('dev_access', access);
    localStorage.setItem('dev_refresh', refresh);
    setDevUser(user);
  }, []);

  const loginSdk = useCallback(async (access, refresh, user) => {
    localStorage.setItem('sdk_access', access);
    localStorage.setItem('sdk_refresh', refresh);
    setSdkUser(user);
    const role = await getUserRole(user.id).catch(() => 'submitter');
    setSdkRole(role);
  }, []);

  const logoutDev = useCallback(() => {
    localStorage.removeItem('dev_access');
    localStorage.removeItem('dev_refresh');
    setDevUser(null);
  }, []);

  const logoutSdk = useCallback(() => {
    localStorage.removeItem('sdk_access');
    localStorage.removeItem('sdk_refresh');
    setSdkUser(null);
    setSdkRole(null);
  }, []);

  const logout = useCallback(() => {
    logoutDev();
    logoutSdk();
  }, [logoutDev, logoutSdk]);

  return (
    <AuthContext.Provider value={{
      devUser, sdkUser, sdkRole,
      activeMode, isAdmin, isReviewer, isSubmitter,
      loading,
      loginDev, loginSdk,
      logoutDev, logoutSdk, logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
