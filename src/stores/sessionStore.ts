'use client';

import { create } from 'zustand';
import { ApiError, authApi, type RegisterBody, type UserProfile, type UserRole } from '@/lib/api';
import { clearSessionCookies, readToken, writeRolesCookie, writeSessionCookies } from '@/lib/cookies';

type SessionState = {
  /** true hasta que hydrate() termina de revisar si hay una sesión guardada. */
  loading: boolean;
  token: string | null;
  user: UserProfile | null;
  /** true justo después de crear la cuenta (HU-01), para dar la bienvenida. */
  isNewAccount: boolean;
  register: (body: RegisterBody) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  /** Cierra la sesión: borra las cookies y el estado al instante e invalida el JWT en la API. */
  logout: () => Promise<void>;
  /** Lee la cookie y pide /user/me. Si la API responde 401, limpia la sesión. */
  hydrate: () => Promise<void>;
  dismissWelcome: () => void;
  /** Reemplaza el perfil en memoria tras editarlo (HU-03) y sincroniza la cookie de roles. */
  setProfile: (profile: UserProfile) => void;
  /** true si la persona tiene al menos uno de esos roles. */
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
    // Primero se limpia todo, para que la interfaz reaccione de inmediato aunque la red tarde.
    clearSessionCookies();
    set({ token: null, user: null, isNewAccount: false, loading: false });
    if (token) await authApi.logout(token).catch(() => undefined);
  },

  hydrate: () => {
    // React StrictMode ejecuta los efectos dos veces en desarrollo: se comparte la misma petición.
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
        // Solo un 401 invalida la sesión: un corte de red no debe cerrarla.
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

/** Hook de sesión para componentes de cliente: `const { user, token, login, hasRole } = useSession()`. */
export const useSession = () => useSessionStore();

/**
 * Se llama cuando la API responde 401 a una petición hecha con `failedToken`. Cierra la
 * sesión solo si ese token sigue siendo el de la sesión activa. Devuelve true si la cerró.
 */
export function expireSession(failedToken: string): boolean {
  const { token, logout } = useSessionStore.getState();
  if (!token || token !== failedToken) return false;
  void logout();
  return true;
}
