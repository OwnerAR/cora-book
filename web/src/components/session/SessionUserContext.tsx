"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { getMe } from "@/lib/api";
import type { User } from "@/lib/types";

type SessionUserContextValue = {
  user: User;
  setUser: (u: User) => void;
  refreshUser: () => Promise<User | null>;
};

const SessionUserContext = createContext<SessionUserContextValue | null>(null);

export function SessionUserProvider({
  user,
  setUser,
  children,
}: {
  user: User;
  setUser: (u: User) => void;
  children: ReactNode;
}) {
  const refreshUser = useCallback(async () => {
    try {
      const me = await getMe();
      setUser(me);
      return me;
    } catch {
      return null;
    }
  }, [setUser]);

  const value = useMemo(
    () => ({ user, setUser, refreshUser }),
    [user, setUser, refreshUser],
  );

  return (
    <SessionUserContext.Provider value={value}>
      {children}
    </SessionUserContext.Provider>
  );
}

export function useSessionUser() {
  const ctx = useContext(SessionUserContext);
  if (!ctx) {
    throw new Error("useSessionUser harus di dalam SessionUserProvider");
  }
  return ctx;
}

export function useSessionUserOptional() {
  return useContext(SessionUserContext);
}