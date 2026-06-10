import { api } from '@/lib/api';
import type { AuthResponse, User } from '@/types';

class AuthService {
  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await api.post<{ success: boolean; data: AuthResponse }>('/api/auth/login', {
      email,
      password,
    });
    return res.data;
  }

  async register(email: string, password: string, name: string): Promise<AuthResponse> {
    const res = await api.post<{ success: boolean; data: AuthResponse }>('/api/auth/register', {
      email,
      password,
      name,
    });
    return res.data;
  }

  async googleLogin(idToken: string): Promise<AuthResponse> {
    const res = await api.post<{ success: boolean; data: AuthResponse }>('/api/auth/google', {
      idToken,
    });
    return res.data;
  }

  async refreshToken(token: string): Promise<AuthResponse> {
    const res = await api.post<{ success: boolean; data: AuthResponse }>('/api/auth/refresh', {
      refreshToken: token,
    });
    return res.data;
  }

  async logout(refreshToken: string): Promise<void> {
    await api.post('/api/auth/logout', { refreshToken });
  }

  async getProfile(): Promise<User> {
    const res = await api.get<{ success: boolean; data: User }>('/api/auth/profile');
    return res.data;
  }
}

export const authService = new AuthService();
