import { useState, useEffect } from "react";
import { type AuthUser, getSavedUser, clearToken, saveToken, saveUser } from "./api";

export type Profile = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  created_at: string;
};

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(() => getSavedUser());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setUser(getSavedUser());
    setLoading(false);
  }, []);

  const isAdmin = user?.role === "admin";

  const firstName =
    user?.firstName?.trim() || user?.email?.split("@")[0] || "friend";

  function login(token: string, userData: AuthUser) {
    saveToken(token);
    saveUser(userData);
    setUser(userData);
  }

  function logout() {
    clearToken();
    setUser(null);
  }

  return { user, isAdmin, loading, firstName, login, logout };
}
