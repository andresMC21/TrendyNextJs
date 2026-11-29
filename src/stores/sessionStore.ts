'use client';

import { create } from 'zustand';
import { ApiError, authApi, type RegisterBody, type UserProfile, type UserRole } from '@/lib/api';
import { clearSessionCookies, readToken, writeRolesCookie, writeSessionCookies } from '@/lib/cookies';

type SessionState = {
  loading: boolean;
  token: string | null;
  user: UserProfile | null;
  isNewAccount: boolean;
  register: (body: RegisterBody) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  dismissWelcome: () => void;
  setProfile: (profile: UserProfile) => void;
  hasRole: (...roles: UserRole[]) => boolean;
};

let hydration: Promise<void> | null = null;

export const useSessionStore = create<SessionState>()((set, get) => ({
  loading: true,
  token: null,
  user: null,
  isNewAccount: false,

  register: async (body) => {
    const { token, ...profile } = await authApi.register(body);
    writeSessionCookies(token, profile.role);
    set({ token, user: profile, isNewAccount: true, loading: false });
  },

  login: async (email, password) => {
    const { token } = await authApi.login(email, password);
    const profile = await authApi.me(token);
    writeSessionCookies(token, profile.role);
    set({ token, user: profile, isNewAccount: false, loading: false });
  },

  logout: async () => {
    const { token } = get();
    clearSessionCookies();
    set({ token: null, user: null, isNewAccount: false, loading: false });
    if (token) await authApi.logout(token).catch(() => undefined);
  },

  hydrate: () => {
    hydration ??= (async () => {
      const token = readToken();
      if (!token) {
        set({ loading: false });
        return;
      }
      try {
        const profile = await authApi.me(token);
        writeRolesCookie(profile.role);
        set({ token, user: profile, loading: false });
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) clearSessionCookies();
        set({ loading: false });
      }
    })().finally(() => {
      hydration = null;
    });
    return hydration;
  },

  dismissWelcome: () => set({ isNewAccount: false }),

  setProfile: (profile) => {
    set({ user: profile });
    if (get().token) writeRolesCookie(profile.role);
  },

  hasRole: (...roles) => {
    const user = get().user;
    return !!user && roles.some((role) => user.role.includes(role));
  },
}));

export const useSession = () => useSessionStore();

export function expireSession(failedToken: string): boolean {
  const { token, logout } = useSessionStore.getState();
  if (!token || token !== failedToken) return false;
  void logout();
  return true;
}
