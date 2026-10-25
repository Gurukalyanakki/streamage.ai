import { apiClient } from './apiClient';
import {
  SOPOptimizationAnalysisResult,
  SOPOptimizationRecommendation,
} from '../types';

export const sopOptimizationApi = {
  analyze: async (department_id?: number) => {
    const res = await apiClient.post<SOPOptimizationAnalysisResult>('/sops/optimization/analyze', null, {
      params: department_id ? { department_id } : {},
    });
    return res.data;
  },

  getRecommendations: async (department_id?: number, status_filter?: string) => {
    const res = await apiClient.get<SOPOptimizationRecommendation[]>('/sops/optimization/recommendations', {
      params: {
        ...(department_id ? { department_id } : {}),
        ...(status_filter ? { status_filter } : {}),
      },
    });
    return res.data;
  },

  reviewRecommendation: async (recId: number, action: 'approve' | 'reject' | 'implement', review_notes?: string) => {
    const res = await apiClient.post<SOPOptimizationRecommendation>(`/sops/optimization/recommendations/${recId}/review`, {
      action,
      review_notes,
    });
    return res.data;
  },
};
