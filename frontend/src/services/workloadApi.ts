import { apiClient } from './apiClient';
import { CapacityPlanningResponse } from '../types';

export const workloadApi = {
  getCapacityPlanning: async (departmentId?: number): Promise<CapacityPlanningResponse> => {
    const params = departmentId ? { department_id: departmentId } : {};
    const res = await apiClient.get<CapacityPlanningResponse>('/workload/capacity', { params });
    return res.data;
  },

  executeRebalance: async (taskIds: number[], toUserId: number, reason?: string) => {
    const res = await apiClient.post('/workload/rebalance', {
      task_ids: taskIds,
      to_user_id: toUserId,
      reason: reason || 'AI Workload Rebalance'
    });
    return res.data;
  }
};
