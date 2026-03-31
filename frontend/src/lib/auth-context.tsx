'use client';

import React, { createContext, startTransition, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import api, { clearAccessToken, extractApiError, refreshSession, setAccessToken } from './api';
import type {
  ApiResponse,
  AuthChallenge,
  AuthSession,
  AuthVerificationResult,
  GoogleRegistrationResult,
  User,
} from '@/types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  acceptSession: (session: AuthSession, redirectTo?: string) => void;
  login: (email: string, password: string) => Promise<AuthChallenge>;
  loginWithGoogle: (code: string, redirectUri: string) => Promise<void>;
  registerWithGoogle: (code: string, redirectUri: string) => Promise<GoogleRegistrationResult>;
  register: (data: RegisterData) => Promise<AuthChallenge>;
  verifyCode: (challengeId: string, code: string) => Promise<AuthVerificationResult>;
  resendCode: (challengeId: string) => Promise<AuthChallenge>;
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

  const completeSession = (session: AuthSession, redirectTo = '/dashboard') => {
    setAccessToken(session.accessToken);
    setUser(session.user);
    startTransition(() => router.push(redirectTo));
  };

  const login = async (email: string, password: string) => {
    const { data } = await api.post<ApiResponse<AuthChallenge>>('/auth/login', { email, password });
    return data.data;
  };

  const loginWithGoogle = async (code: string, redirectUri: string) => {
    const { data } = await api.post<ApiResponse<AuthSession>>('/auth/google/login', { code, redirectUri });
    completeSession(data.data);
  };

  const registerWithGoogle = async (code: string, redirectUri: string) => {
    const { data } = await api.post<ApiResponse<GoogleRegistrationResult>>('/auth/google/register', {
      code,
      redirectUri,
    });
    return data.data;
  };

  const register = async (registerData: RegisterData) => {
    const { data } = await api.post<ApiResponse<AuthChallenge>>('/auth/register', registerData);
    return data.data;
  };

  const verifyCode = async (challengeId: string, code: string) => {
    const { data } = await api.post<ApiResponse<AuthVerificationResult>>('/auth/verify-code', {
      challengeId,
      code,
    });

    if (data.data.purpose === 'LOGIN' && data.data.user && data.data.accessToken) {
      completeSession({
        user: data.data.user,
        accessToken: data.data.accessToken,
      });
    }

    return data.data;
  };

  const resendCode = async (challengeId: string) => {
    const { data } = await api.post<ApiResponse<AuthChallenge>>('/auth/resend-code', { challengeId });
    return data.data;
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
        acceptSession: completeSession,
        login,
        loginWithGoogle,
        registerWithGoogle,
        register,
        verifyCode,
        resendCode,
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
