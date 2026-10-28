import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { taskApi, TaskQueryParams } from '../services/taskApi';
import { TaskCreateInput, TaskUpdateInput } from '../types';

export const TASK_KEYS = {
  all: ['tasks'] as const,
  list: (params?: TaskQueryParams) => ['tasks', 'list', params] as const,
  detail: (id?: number) => ['tasks', 'detail', id] as const,
  workload: (departmentId?: number) => ['workload', departmentId] as const,
  users: (departmentId?: number) => ['users', departmentId] as const,
};

export const useTasks = (params?: TaskQueryParams) => {
  return useQuery({
    queryKey: TASK_KEYS.list(params),
    queryFn: () => taskApi.getTasks(params),
    staleTime: 1000 * 30, // 30 seconds
  });
};

export const useTaskDetail = (id?: number) => {
  return useQuery({
    queryKey: TASK_KEYS.detail(id),
    queryFn: () => (id ? taskApi.getTaskById(id) : null),
    enabled: !!id,
  });
};

export const useCreateTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TaskCreateInput) => taskApi.createTask(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['workload'] });
    },
  });
};

export const useUpdateTaskStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => taskApi.patchTaskStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['workload'] });
    },
  });
};

export const useAssignTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, assigneeId }: { id: number; assigneeId: number | null }) => taskApi.patchTaskAssign(id, assigneeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['workload'] });
    },
  });
};

export const useUpdateTaskPriority = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, priority }: { id: number; priority: string }) => taskApi.patchTaskPriority(id, priority),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.all });
    },
  });
};

export const useDeleteTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => taskApi.deleteTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['workload'] });
    },
  });
};

export const useEmployeeWorkload = (departmentId?: number) => {
  return useQuery({
    queryKey: TASK_KEYS.workload(departmentId),
    queryFn: () => taskApi.getWorkload(departmentId),
  });
};

export const useDepartmentEmployees = (departmentId?: number) => {
  return useQuery({
    queryKey: TASK_KEYS.users(departmentId),
    queryFn: () => taskApi.getEmployeesByDepartment(departmentId),
  });
};

export const useRecommendAIPriority = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: number) => taskApi.recommendAIPriority(taskId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.all });
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.detail(data.id) });
    },
  });
};

export const useApproveAIPriority = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: number) => taskApi.approveAIPriority(taskId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.all });
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.detail(data.id) });
    },
  });
};

export const useRejectAIPriority = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: number) => taskApi.rejectAIPriority(taskId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.all });
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.detail(data.id) });
    },
  });
};
