import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";

import { apiFetch, clearToken, getToken, setToken } from "@/lib/api";
import { clearSessionBlocks } from "@/lib/moderation";
import type { AuthUser } from "@/types/user";

type AuthResponse = {
  accessToken: string;
  user: { id: string; email: string; username: string | null };
};

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (email: string, password: string, username: string) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = await getToken();
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const me = await apiFetch<AuthUser>("/auth/me");
      setUser(me);
    } catch {
      await clearToken();
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refreshUser().finally(() => setIsLoading(false));
  }, [refreshUser]);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const res = await apiFetch<AuthResponse>("/auth/login", {
        method: "POST",
        body: { identifier, password },
        auth: false,
      });
      await setToken(res.accessToken);
      await refreshUser();
    },
    [refreshUser],
  );

  const register = useCallback(
    async (email: string, password: string, username: string) => {
      const res = await apiFetch<AuthResponse>("/auth/register", {
        method: "POST",
        body: { email, password, username },
        auth: false,
      });
      await setToken(res.accessToken);
      await refreshUser();
    },
    [refreshUser],
  );

  const logout = useCallback(async () => {
    await clearToken();
    clearSessionBlocks();
    setUser(null);
  }, []);

  const deleteAccount = useCallback(
    async (password: string) => {
      await apiFetch("/user/me", { method: "DELETE", body: { password } });
      await logout();
    },
    [logout],
  );

  const value = useMemo(
    () => ({ user, isLoading, login, register, logout, deleteAccount, refreshUser }),
    [user, isLoading, login, register, logout, deleteAccount, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
