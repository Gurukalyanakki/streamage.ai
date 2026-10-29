import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../services/dashboardApi';

export const DASHBOARD_KEYS = {
  all: ['dashboard'] as const,
  overview: ['dashboard', 'overview'] as const,
  tasks: ['dashboard', 'tasks'] as const,
  departments: ['dashboard', 'departments'] as const,
  projects: ['dashboard', 'projects'] as const,
  blockers: ['dashboard', 'blockers'] as const,
  trends: (days?: number) => ['dashboard', 'trends', days] as const,
};

export const useDashboardOverview = () => {
  return useQuery({
    queryKey: DASHBOARD_KEYS.overview,
    queryFn: () => dashboardApi.getOverview(),
    staleTime: 1000 * 15,
  });
};

export const useDashboardTasks = () => {
  return useQuery({
    queryKey: DASHBOARD_KEYS.tasks,
    queryFn: () => dashboardApi.getTasks(),
    staleTime: 1000 * 15,
  });
};

export const useDashboardDepartments = () => {
  return useQuery({
    queryKey: DASHBOARD_KEYS.departments,
    queryFn: () => dashboardApi.getDepartments(),
    staleTime: 1000 * 15,
  });
};

export const useDashboardProjects = () => {
  return useQuery({
    queryKey: DASHBOARD_KEYS.projects,
    queryFn: () => dashboardApi.getProjects(),
    staleTime: 1000 * 15,
  });
};

export const useDashboardBlockers = () => {
  return useQuery({
    queryKey: DASHBOARD_KEYS.blockers,
    queryFn: () => dashboardApi.getBlockers(),
    staleTime: 1000 * 15,
  });
};

export const useDashboardTrends = (days: number = 7) => {
  return useQuery({
    queryKey: DASHBOARD_KEYS.trends(days),
    queryFn: () => dashboardApi.getTrends(days),
    staleTime: 1000 * 15,
  });
};
