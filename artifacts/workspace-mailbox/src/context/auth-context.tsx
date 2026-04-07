import React, { createContext, useContext, useState, useEffect } from "react";

interface AuthState {
  isLoggedIn: boolean;
  userEmail: string;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

const AUTH_KEY = "dejoiy_auth";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    try { return JSON.parse(localStorage.getItem(AUTH_KEY) || "false"); }
    catch { return false; }
  });
  const [userEmail, setUserEmail] = useState(() => {
    try { return localStorage.getItem("dejoiy_email") || ""; }
    catch { return ""; }
  });

  const login = async (email: string, _password: string): Promise<boolean> => {
    await new Promise(r => setTimeout(r, 800));
    const valid = email.includes("@");
    if (valid) {
      setIsLoggedIn(true);
      setUserEmail(email);
      localStorage.setItem(AUTH_KEY, "true");
      localStorage.setItem("dejoiy_email", email);
    }
    return valid;
  };

  const logout = () => {
    setIsLoggedIn(false);
    setUserEmail("");
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem("dejoiy_email");
  };

  return (
    <AuthContext.Provider value={{ isLoggedIn, userEmail, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
