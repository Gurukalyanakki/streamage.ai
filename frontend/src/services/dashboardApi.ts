import { apiClient } from './apiClient';
import {
  DashboardOverviewResponse,
  DashboardTasksResponse,
  DashboardDepartmentMetric,
  DashboardProjectMetric,
  DashboardBlockersResponse,
  DashboardTrendItem,
} from '../types';

export const dashboardApi = {
  getOverview: async () => {
    const res = await apiClient.get<DashboardOverviewResponse>('/dashboard/overview');
    return res.data;
  },

  getTasks: async () => {
    const res = await apiClient.get<DashboardTasksResponse>('/dashboard/tasks');
    return res.data;
  },

  getDepartments: async () => {
    const res = await apiClient.get<DashboardDepartmentMetric[]>('/dashboard/departments');
    return res.data;
  },

  getProjects: async () => {
    const res = await apiClient.get<DashboardProjectMetric[]>('/dashboard/projects');
    return res.data;
  },

  getBlockers: async () => {
    const res = await apiClient.get<DashboardBlockersResponse>('/dashboard/blockers');
    return res.data;
  },

  getTrends: async (days: number = 7) => {
    const res = await apiClient.get<DashboardTrendItem[]>('/dashboard/trends', { params: { days } });
    return res.data;
  },
};
