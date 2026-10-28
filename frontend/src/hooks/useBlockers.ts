import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { blockerApi } from '../services/authApi';
import { TASK_KEYS } from './useTasks';
import { Blocker } from '../types';

export const BLOCKER_KEYS = {
  all: ['blockers'] as const,
  list: (params?: { status?: string; task_id?: number; severity?: string; department_id?: number }) => ['blockers', 'list', params] as const,
  detail: (id?: number) => ['blockers', 'detail', id] as const,
  metrics: ['blockers', 'metrics'] as const,
  prediction: (taskId?: number) => ['blockers', 'prediction', taskId] as const,
};

export const useBlockers = (params?: { status?: string; task_id?: number; severity?: string; department_id?: number }) => {
  return useQuery({
    queryKey: BLOCKER_KEYS.list(params),
    queryFn: () => blockerApi.getBlockers(params),
    staleTime: 1000 * 10,
  });
};

export const useBlockerDetail = (id?: number) => {
  return useQuery({
    queryKey: BLOCKER_KEYS.detail(id),
    queryFn: () => (id ? blockerApi.getBlockerById(id) : null),
    enabled: !!id,
  });
};

export const useBlockerMetrics = () => {
  return useQuery({
    queryKey: BLOCKER_KEYS.metrics,
    queryFn: () => blockerApi.getBlockerMetrics(),
    staleTime: 1000 * 10,
  });
};

export const useCreateBlocker = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Blocker>) => blockerApi.createBlocker(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BLOCKER_KEYS.all });
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['kpis'] });
    },
  });
};

export const useUpdateBlocker = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Blocker> }) => blockerApi.updateBlocker(id, data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: BLOCKER_KEYS.all });
      queryClient.invalidateQueries({ queryKey: BLOCKER_KEYS.detail(updated.id) });
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['kpis'] });
    },
  });
};

export const useResolveBlocker = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, resolution }: { id: number; resolution: string }) => blockerApi.resolveBlocker(id, resolution),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: BLOCKER_KEYS.all });
      queryClient.invalidateQueries({ queryKey: BLOCKER_KEYS.detail(updated.id) });
      queryClient.invalidateQueries({ queryKey: TASK_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['kpis'] });
    },
  });
};

export const usePredictBlockers = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: number) => blockerApi.predictBlockers(taskId),
    onSuccess: (_, taskId) => {
      queryClient.invalidateQueries({ queryKey: BLOCKER_KEYS.prediction(taskId) });
    },
  });
};
