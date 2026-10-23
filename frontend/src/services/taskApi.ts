import { apiClient } from './apiClient';
import { Task, TaskCreateInput, TaskUpdateInput, UserWorkload, User, Project, TaskComment, AIFollowUpItem } from '../types';

export interface TaskQueryParams {
  search?: string;
  department_id?: number;
  project_id?: number;
  assignee_id?: number;
  priority?: string;
  status?: string;
  skip?: number;
  limit?: number;
}

export const taskApi = {
  getTasks: async (params?: TaskQueryParams) => {
    const res = await apiClient.get<Task[]>('/tasks', { params });
    return res.data;
  },

  getTaskById: async (id: number) => {
    const res = await apiClient.get<Task>(`/tasks/${id}`);
    return res.data;
  },

  createTask: async (data: TaskCreateInput) => {
    const res = await apiClient.post<Task>('/tasks', data);
    return res.data;
  },

  updateTask: async (id: number, data: TaskUpdateInput) => {
    const res = await apiClient.put<Task>(`/tasks/${id}`, data);
    return res.data;
  },

  patchTaskStatus: async (id: number, status: string) => {
    const res = await apiClient.patch<Task>(`/tasks/${id}/status`, { status });
    return res.data;
  },

  patchTaskAssign: async (id: number, assignee_id: number | null) => {
    const res = await apiClient.patch<Task>(`/tasks/${id}/assign`, { assignee_id });
    return res.data;
  },

  patchTaskPriority: async (id: number, priority: string) => {
    const res = await apiClient.patch<Task>(`/tasks/${id}/priority`, { priority });
    return res.data;
  },

  deleteTask: async (id: number) => {
    await apiClient.delete(`/tasks/${id}`);
  },

  getEmployeesByDepartment: async (departmentId?: number) => {
    const res = await apiClient.get<User[]>('/users', {
      params: departmentId ? { department_id: departmentId } : {},
    });
    return res.data;
  },

  getProjects: async (departmentId?: number) => {
    const res = await apiClient.get<Project[]>('/projects', {
      params: departmentId ? { department_id: departmentId } : {},
    });
    return res.data;
  },

  getWorkload: async (departmentId?: number) => {
    const res = await apiClient.get<UserWorkload[]>('/users/workload', {
      params: departmentId ? { department_id: departmentId } : {},
    });
    return res.data;
  },

  recommendAIPriority: async (taskId: number) => {
    const res = await apiClient.post<Task>(`/ai/tasks/${taskId}/prioritize`);
    return res.data;
  },

  approveAIPriority: async (taskId: number) => {
    const res = await apiClient.post<Task>(`/tasks/${taskId}/ai-approve`);
    return res.data;
  },

  rejectAIPriority: async (taskId: number) => {
    const res = await apiClient.post<Task>(`/tasks/${taskId}/ai-reject`);
    return res.data;
  },

  // Persistent Comments
  getComments: async (taskId: number): Promise<TaskComment[]> => {
    const res = await apiClient.get<TaskComment[]>(`/tasks/${taskId}/comments`);
    return res.data;
  },

  addComment: async (taskId: number, content: string): Promise<TaskComment> => {
    const res = await apiClient.post<TaskComment>(`/tasks/${taskId}/comments`, { content });
    return res.data;
  },

  deleteComment: async (taskId: number, commentId: number) => {
    await apiClient.delete(`/tasks/${taskId}/comments/${commentId}`);
  },

  // AI Follow-up Intelligence
  getAIFollowUps: async (): Promise<AIFollowUpItem[]> => {
    const res = await apiClient.get<AIFollowUpItem[]>('/tasks-ai/follow-ups');
    return res.data;
  }
};
