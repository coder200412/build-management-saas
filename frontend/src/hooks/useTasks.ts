import { useEffect, useState } from 'react';
import api from '@/lib/api';
import type { ApiResponse, PaginatedResult, ReorderPayload, Task, TaskFilters, TaskPayload } from '@/types';

const toRequestParams = (params: TaskFilters = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => {
      if (value === undefined || value === null) {
        return false;
      }

      if (typeof value === 'string') {
        return value.trim().length > 0;
      }

      return true;
    })
  ) as TaskFilters;

export function useTasks(options: TaskFilters = {}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState<PaginatedResult<Task>['pagination'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const serializedOptions = JSON.stringify(options);

  const fetchTasks = async (params: TaskFilters = options) => {
    try {
      setLoading(true);
      const { data } = await api.get<ApiResponse<PaginatedResult<Task>>>('/tasks', {
        params: toRequestParams(params),
      });
      setTasks(data.data.items);
      setPagination(data.data.pagination);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);
        const parsedOptions = JSON.parse(serializedOptions) as TaskFilters;
        const { data } = await api.get<ApiResponse<PaginatedResult<Task>>>('/tasks', {
          params: toRequestParams(parsedOptions),
        });
        setTasks(data.data.items);
        setPagination(data.data.pagination);
        setError(null);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to fetch tasks');
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, [serializedOptions]);

  const createTask = async (data: TaskPayload) => {
    const response = await api.post<ApiResponse<Task>>('/tasks', data);
    await fetchTasks();
    return response.data.data;
  };

  const updateTask = async (id: string, data: Partial<TaskPayload> & { position?: number }) => {
    const response = await api.patch<ApiResponse<Task>>(`/tasks/${id}`, data);
    setTasks((prev) => prev.map((task) => (task.id === id ? response.data.data : task)));
    return response.data.data;
  };

  const deleteTask = async (id: string) => {
    await api.delete(`/tasks/${id}`);
    setTasks((prev) => prev.filter((task) => task.id !== id));
  };

  const reorderTasks = async (updates: ReorderPayload[]) => {
    await api.post('/tasks/reorder', { updates });
  };

  return {
    tasks,
    setTasks,
    pagination,
    loading,
    error,
    refetch: fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    reorderTasks,
  };
}
