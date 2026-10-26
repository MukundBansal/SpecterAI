import { createContext, useContext, useState, useEffect } from "react";
import {
  getToken,
  getUser,
  login as apiLogin,
  register as apiRegister,
  logout as apiLogout,
  getMe,
  setUser as storeUser,
  isAuthenticated as checkAuth,
} from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getUser());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // On mount, verify token is still valid
    if (checkAuth()) {
      getMe()
        .then((u) => {
          setUser(u);
          storeUser(u);
        })
        .catch(() => {
          // Token expired
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const data = await apiLogin(email, password);
    setUser(data.user);
    return data;
  };

  const register = async (email, password, name, workspaceName) => {
    const data = await apiRegister(email, password, name, workspaceName);
    setUser(data.user);
    return data;
  };

  const logout = () => {
    apiLogout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user && checkAuth(),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
