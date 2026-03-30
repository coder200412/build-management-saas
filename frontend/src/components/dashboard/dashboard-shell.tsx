'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid, LogOut, Shield, Sparkles } from 'lucide-react';
import { AuthGuard } from '@/components/auth-guard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';

interface DashboardShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  actions?: ReactNode;
  requireAdmin?: boolean;
}

export function DashboardShell({
  title,
  subtitle,
  children,
  actions,
  requireAdmin = false,
}: DashboardShellProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const nav = [
    { href: '/dashboard', label: 'Workspace', icon: LayoutGrid },
    ...(user?.role === 'ADMIN' ? [{ href: '/dashboard/admin', label: 'Admin', icon: Shield }] : []),
  ];

  return (
    <AuthGuard requireAdmin={requireAdmin}>
      <div className="min-h-screen px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row">
          <aside className="panel panel-muted flex w-full flex-col justify-between p-5 lg:w-80">
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.32em] text-slate-400">TaskForge</p>
                  <p className="mt-2 font-display text-2xl font-semibold text-slate-950">Ops cockpit</p>
                </div>
                <div className="rounded-2xl bg-canvas-100 p-3 text-canvas-700">
                  <Sparkles className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-8 rounded-[28px] border border-white/70 bg-white/90 p-5">
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Signed in as</p>
                <p className="mt-3 font-display text-xl font-semibold text-slate-950">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="mt-1 text-sm text-slate-500">{user?.email}</p>
                <div className="mt-4">
                  <Badge className={user?.role === 'ADMIN' ? 'bg-canvas-100 text-canvas-700' : 'bg-teal-soft text-teal-800'}>
                    {user?.role === 'ADMIN' ? 'Admin workspace' : 'Member workspace'}
                  </Badge>
                </div>
              </div>

              <nav className="mt-6 space-y-2">
                {nav.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;

                  return (
                    <Link
                      key={item.href}
                      className={cn(
                        'flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition',
                        isActive
                          ? 'bg-slate-950 text-white shadow-lg shadow-slate-900/15'
                          : 'text-slate-600 hover:bg-white/80 hover:text-slate-950'
                      )}
                      href={item.href}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <Button className="mt-8 w-full justify-center gap-2" variant="secondary" onClick={() => void logout()}>
              <LogOut className="h-4 w-4" />
              Log out
            </Button>
          </aside>

          <div className="flex-1 space-y-6">
            <header className="panel p-6 sm:p-8">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Workspace overview</p>
                  <h1 className="mt-3 font-display text-4xl font-semibold text-slate-950">{title}</h1>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">{subtitle}</p>
                </div>
                {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
              </div>
            </header>

            {children}
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
