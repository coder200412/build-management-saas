import { useState } from 'react';
import api from '@/lib/api';
import type { AiTaskSuggestion, ApiResponse } from '@/types';

export function useAiTaskSuggestions() {
  const [suggestions, setSuggestions] = useState<AiTaskSuggestion[]>([]);
  const [loading, setLoading] = useState(false);

  const generateSuggestions = async (prompt: string, limit = 5) => {
    setLoading(true);

    try {
      const { data } = await api.post<ApiResponse<AiTaskSuggestion[]>>('/ai/task-suggestions', {
        prompt,
        limit,
      });
      setSuggestions(data.data);
      return data.data;
    } finally {
      setLoading(false);
    }
  };

  return {
    suggestions,
    setSuggestions,
    loading,
    generateSuggestions,
  };
}
