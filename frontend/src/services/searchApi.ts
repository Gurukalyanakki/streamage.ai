import { apiClient } from './apiClient';
import { GlobalSearchResponse } from '../types';

export const searchApi = {
  search: async (q: string): Promise<GlobalSearchResponse> => {
    const res = await apiClient.get<GlobalSearchResponse>('/search', { params: { q } });
    return res.data;
  }
};
