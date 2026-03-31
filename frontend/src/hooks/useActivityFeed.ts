import { useCallback, useEffect, useState } from 'react';
import api from '@/lib/api';
import type { ActivityLog, ApiResponse } from '@/types';

export function useActivityFeed(limit = 10) {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get<ApiResponse<ActivityLog[]>>('/activity', {
        params: { limit },
      });
      setActivities(data.data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch activity feed');
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    activities,
    loading,
    error,
    refetch,
  };
}
