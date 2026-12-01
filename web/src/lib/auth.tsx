"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { setUnauthorizedHandler } from "./api-client";
import { login as loginRequest } from "./catalog-api";
import type { SessionUser, UserRole } from "./types";

/** The brief requires the token to be kept in localStorage (HU-03 #4; risk R5). */
export const TOKEN_STORAGE_KEY = "upc-catalog.accessToken";

interface AuthState {
  /** False until localStorage has been read, so pages don't redirect before hydration. */
  ready: boolean;
  token: string | null;
  user: SessionUser | null;
  isAdmin: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

/**
 * Reads username and role from the token payload, only for display and to hide
 * actions. The API verifies the token and enforces the roles on every request.
 */
export function decodeSession(token: string): SessionUser | null {
  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(base64)) as { username?: unknown; role?: unknown };
    const roles: UserRole[] = ["admin", "manager"];
    if (typeof json.username === "string" && roles.includes(json.role as UserRole)) {
      return { username: json.username, role: json.role as UserRole };
    }
  } catch {
    // Malformed token: treated as no session.
  }
  return null;
}

/*
 * The token store is localStorage, read with useSyncExternalStore: the session
 * survives reloads (HU-03 #4) and stays in sync across tabs (the "storage" event).
 */
const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === TOKEN_STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function readToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null; // Storage unavailable (e.g. blocked by the browser).
  }
}

function writeToken(next: string | null): void {
  try {
    if (next) window.localStorage.setItem(TOKEN_STORAGE_KEY, next);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Storage unavailable: nothing to persist.
  }
  listeners.forEach((listener) => listener());
}

/** On the server (and during hydration) there is no localStorage yet: "not ready". */
const getServerSnapshot = (): undefined => undefined;

export function AuthProvider({ children }: { children: ReactNode }) {
  const stored = useSyncExternalStore<string | null | undefined>(
    subscribe,
    readToken,
    getServerSnapshot,
  );

  const logout = useCallback(() => writeToken(null), []);

  // A 401 on an authenticated request means the stored token is no longer valid.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = useCallback(async (username: string, password: string) => {
    const { accessToken } = await loginRequest(username, password);
    writeToken(accessToken);
  }, []);

  const value = useMemo<AuthState>(() => {
    const user = stored ? decodeSession(stored) : null;
    return {
      ready: stored !== undefined,
      // An unreadable token is treated as no session.
      token: user ? (stored ?? null) : null,
      user,
      isAdmin: user?.role === "admin",
      login,
      logout,
    };
  }, [stored, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
