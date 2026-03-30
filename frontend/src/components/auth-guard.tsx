'use client';

import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Spinner } from '@/components/ui/spinner';

interface AuthGuardProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

export function AuthGuard({ children, requireAdmin = false }: AuthGuardProps) {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!user) {
      router.replace('/login');
      return;
    }

    if (requireAdmin && user.role !== 'ADMIN') {
      router.replace('/dashboard');
    }
  }, [loading, requireAdmin, router, user]);

  if (loading || !user || (requireAdmin && user.role !== 'ADMIN')) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6 py-10">
        <div className="panel panel-muted flex w-full max-w-md flex-col items-center gap-4 p-10 text-center">
          <Spinner className="h-10 w-10 text-canvas-600" />
          <div>
            <p className="font-display text-xl font-semibold">Preparing your workspace</p>
            <p className="mt-2 text-sm text-slate-500">We&apos;re validating your session and loading the dashboard.</p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
