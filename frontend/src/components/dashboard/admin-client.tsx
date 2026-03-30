'use client';

import { useDeferredValue, useEffect, useState } from 'react';
import { Search, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import api, { extractApiError } from '@/lib/api';
import type { ApiResponse, PaginatedResult, Role, User } from '@/types';

export function AdminClient() {
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState<PaginatedResult<User>['pagination'] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        setLoading(true);
        const { data } = await api.get<ApiResponse<PaginatedResult<User>>>('/users', {
          params: {
            search: deferredSearch,
            page,
            limit: 12,
          },
        });
        setUsers(data.data.items);
        setPagination(data.data.pagination);
      } catch (error) {
        toast.error(extractApiError(error));
      } finally {
        setLoading(false);
      }
    };

    void loadUsers();
  }, [deferredSearch, page]);

  const updateRole = async (user: User, role: Role) => {
    try {
      const { data } = await api.patch<ApiResponse<User>>(`/users/${user.id}`, { role });
      setUsers((previous) => previous.map((item) => (item.id === user.id ? data.data : item)));
      toast.success('User role updated.');
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  const toggleStatus = async (user: User) => {
    try {
      const { data } = await api.patch<ApiResponse<User>>(`/users/${user.id}/toggle-status`);
      setUsers((previous) => previous.map((item) => (item.id === user.id ? data.data : item)));
      toast.success('User status updated.');
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  const removeUser = async (user: User) => {
    if (!window.confirm(`Delete ${user.email}?`)) {
      return;
    }

    try {
      await api.delete(`/users/${user.id}`);
      setUsers((previous) => previous.filter((item) => item.id !== user.id));
      toast.success('User removed.');
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  return (
    <DashboardShell
      requireAdmin
      title="Admin control room"
      subtitle="Manage access, review account activity, and keep workspace permissions aligned with the team structure."
      actions={
        <Badge className="bg-canvas-100 text-canvas-700">
          <ShieldCheck className="mr-2 h-3.5 w-3.5" />
          Admin only
        </Badge>
      }
    >
      <section className="panel p-5">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="field pl-11"
            placeholder="Search by name or email"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </label>
      </section>

      <section className="space-y-4">
        {loading ? (
          <div className="panel flex min-h-[240px] items-center justify-center">
            <Spinner className="h-8 w-8 text-canvas-600" />
          </div>
        ) : (
          users.map((user) => (
            <article key={user.id} className="panel p-5">
              <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="font-display text-2xl font-semibold text-slate-950">
                      {user.firstName} {user.lastName}
                    </h2>
                    <Badge className={user.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}>
                      {user.isActive ? 'Active' : 'Disabled'}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{user.email}</p>
                  <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
                    <span className="rounded-full bg-slate-100 px-3 py-1.5">{user._count?.tasks || 0} tasks</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1.5">{user._count?.categories || 0} categories</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1.5">
                      Joined {new Date(user.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 px-3 py-2 text-sm">
                    <UserCog className="h-4 w-4 text-canvas-700" />
                    <select
                      className="bg-transparent outline-none"
                      value={user.role}
                      onChange={(event) => void updateRole(user, event.target.value as Role)}
                    >
                      <option value="USER">User</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </div>
                  <Button variant="secondary" onClick={() => void toggleStatus(user)}>
                    {user.isActive ? 'Disable' : 'Enable'}
                  </Button>
                  <Button variant="ghost" onClick={() => void removeUser(user)}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </div>
            </article>
          ))
        )}
      </section>

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          Page {pagination?.page || 1} of {pagination?.totalPages || 1}
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" disabled={!pagination || pagination.page <= 1} onClick={() => setPage((value) => Math.max(value - 1, 1))}>
            Previous
          </Button>
          <Button
            variant="secondary"
            disabled={!pagination || pagination.page >= pagination.totalPages}
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </DashboardShell>
  );
}
