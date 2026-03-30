import { useEffect, useState } from 'react';
import api from '@/lib/api';
import type { ApiResponse, Category, CategoryPayload } from '@/types';

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const { data } = await api.get<ApiResponse<Category[]>>('/categories');
        setCategories(data.data);
        setError(null);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to fetch categories');
      } finally {
        setLoading(false);
      }
    };

    void fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const { data } = await api.get<ApiResponse<Category[]>>('/categories');
      setCategories(data.data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch categories');
    } finally {
      setLoading(false);
    }
  };

  const createCategory = async (data: CategoryPayload) => {
    const response = await api.post<ApiResponse<Category>>('/categories', data);
    setCategories((prev) => [...prev, response.data.data]);
    return response.data.data;
  };

  const updateCategory = async (id: string, data: Partial<CategoryPayload>) => {
    const response = await api.patch<ApiResponse<Category>>(`/categories/${id}`, data);
    setCategories((prev) => prev.map((cat) => (cat.id === id ? response.data.data : cat)));
    return response.data.data;
  };

  const deleteCategory = async (id: string) => {
    await api.delete(`/categories/${id}`);
    setCategories((prev) => prev.filter((cat) => cat.id !== id));
  };

  return {
    categories,
    loading,
    error,
    refetch: fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  };
}
