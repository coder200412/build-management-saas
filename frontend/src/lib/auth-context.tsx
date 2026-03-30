'use client';

import React, { createContext, startTransition, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import api, { clearAccessToken, extractApiError, refreshSession, setAccessToken } from './api';
import type { ApiResponse, AuthSession, User } from '@/types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    void initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      const token = await refreshSession();

      if (!token) {
        setUser(null);
        return;
      }

      const { data } = await api.get<ApiResponse<User>>('/auth/me');
      setUser(data.data);
    } catch (error) {
      clearAccessToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const { data } = await api.post<ApiResponse<AuthSession>>('/auth/login', { email, password });
    setAccessToken(data.data.accessToken);
    setUser(data.data.user);
    startTransition(() => router.push('/dashboard'));
  };

  const register = async (registerData: RegisterData) => {
    const { data } = await api.post<ApiResponse<AuthSession>>('/auth/register', registerData);
    setAccessToken(data.data.accessToken);
    setUser(data.data.user);
    startTransition(() => router.push('/dashboard'));
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error(extractApiError(error));
    } finally {
      clearAccessToken();
      setUser(null);
      startTransition(() => router.push('/login'));
    }
  };

  const refreshUser = async () => {
    const { data } = await api.get<ApiResponse<User>>('/auth/me');
    setUser(data.data);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
