import { create } from 'zustand';
import Cookies from 'js-cookie';
import type { User } from '@/types';
import { api, setAccessToken, getAccessToken } from '@/lib/api';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  googleLogin: (idToken: string) => Promise<void>;
  refreshAuth: () => Promise<void>;
  setUser: (user: User) => void;
  setAccessToken: (token: string) => void;
  initialize: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true,

  initialize: () => {
    const token = getAccessToken();
    if (token) {
      set({ accessToken: token, isLoading: true });
      get().refreshAuth().finally(() => set({ isLoading: false }));
    } else {
      set({ isLoading: false });
    }
  },

  login: async (email: string, password: string) => {
    const res = await api.post<{
      success: boolean;
      data: { accessToken: string; refreshToken: string; user: User };
    }>('/api/auth/login', { email, password });

    const { accessToken, refreshToken, user } = res.data;
    setAccessToken(accessToken);
    Cookies.set('refreshToken', refreshToken, { expires: 30, secure: true, sameSite: 'strict' });
    set({ user, accessToken, isAuthenticated: true });
  },

  register: async (email: string, password: string, name: string) => {
    const res = await api.post<{
      success: boolean;
      data: { accessToken: string; refreshToken: string; user: User };
    }>('/api/auth/register', { email, password, name });

    const { accessToken, refreshToken, user } = res.data;
    setAccessToken(accessToken);
    Cookies.set('refreshToken', refreshToken, { expires: 30, secure: true, sameSite: 'strict' });
    set({ user, accessToken, isAuthenticated: true });
  },

  googleLogin: async (idToken: string) => {
    const res = await api.post<{
      success: boolean;
      data: { accessToken: string; refreshToken: string; user: User };
    }>('/api/auth/google', { idToken });

    const { accessToken, refreshToken, user } = res.data;
    setAccessToken(accessToken);
    Cookies.set('refreshToken', refreshToken, { expires: 30, secure: true, sameSite: 'strict' });
    set({ user, accessToken, isAuthenticated: true });
  },

  logout: async () => {
    try {
      const refreshToken = Cookies.get('refreshToken');
      await api.post('/api/auth/logout', { refreshToken });
    } catch {
      // ignore
    }
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    set({ user: null, accessToken: null, isAuthenticated: false });
  },

  refreshAuth: async () => {
    try {
      const refreshToken = Cookies.get('refreshToken');
      if (!refreshToken) {
        set({ isLoading: false, isAuthenticated: false });
        return;
      }
      const res = await api.post<{
        success: boolean;
        data: { accessToken: string; user: User };
      }>('/api/auth/refresh', { refreshToken });

      const { accessToken, user } = res.data;
      setAccessToken(accessToken);
      set({ user, accessToken, isAuthenticated: true, isLoading: false });
    } catch {
      Cookies.remove('accessToken');
      Cookies.remove('refreshToken');
      set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
    }
  },

  setUser: (user: User) => set({ user }),
  setAccessToken: (token: string) => {
    setAccessToken(token);
    set({ accessToken: token });
  },
}));
