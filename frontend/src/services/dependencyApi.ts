import { apiClient } from './apiClient';
import { DependencyGraphResponse } from '../types';

export const dependencyApi = {
  getGraph: async (departmentId?: number): Promise<DependencyGraphResponse> => {
    const params = departmentId ? { department_id: departmentId } : {};
    const res = await apiClient.get<DependencyGraphResponse>('/dependencies/graph', { params });
    return res.data;
  }
};
