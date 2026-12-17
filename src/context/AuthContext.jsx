import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/services';
import { setUnauthorizedHandler, tokenStore } from '../api/client';
import { ROLES } from '../utils/constants';

const AuthContext = createContext(null);

// Only these roles use the web app. Students and staff use the mobile app.
const WEB_ROLES = [ROLES.ADMIN, ROLES.DEPARTMENT];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // Any 401 from the API (expired or invalid token) signs the user out
  useEffect(() => setUnauthorizedHandler(logout), [logout]);

  // Restore the session after a page refresh
  useEffect(() => {
    if (!tokenStore.get()) return;
    authApi
      .me()
      .then((res) => (WEB_ROLES.includes(res.data.role) ? setUser(res.data) : logout()))
      .catch(logout)
      .finally(() => setLoading(false));
  }, [logout]);

  const login = useCallback(async (email, password) => {
    const res = await authApi.login(email, password);
    const { token, user: u } = res.data;
    if (!WEB_ROLES.includes(u.role)) {
      throw new Error('This web portal is for administrators and departments. Students and staff use the UPTMCares mobile app.');
    }
    tokenStore.set(token);
    setUser(u);
    return u;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      logout,
      setUser,
      updateToken: tokenStore.set,
      isAdmin: user?.role === ROLES.ADMIN,
      isDepartment: user?.role === ROLES.DEPARTMENT,
      // The department's person in charge: can manage the team and give complaints to staff
      isPic: user?.role === ROLES.DEPARTMENT && Boolean(user?.isPic),
    }),
    [user, loading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
