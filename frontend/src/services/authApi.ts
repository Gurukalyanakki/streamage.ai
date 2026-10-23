import { apiClient } from './apiClient';
import { User, Task, Project, Blocker, Department, SOP, KPIMetrics, AIBlockerPredictionResult, BlockerMetricsResponse } from '../types';

export const authApi = {
  login: async (identifier: string, password: string) => {
    const res = await apiClient.post<{ access_token: string; refresh_token?: string; token_type: string; user: User }>('/auth/login', {
      identifier,
      password,
    });
    return res.data;
  },
  register: async (userData: { employee_code: string; full_name: string; email: string; password: string; department_id?: number; title?: string }) => {
    const res = await apiClient.post<User>('/auth/register', userData);
    return res.data;
  },
  getPublicDepartments: async () => {
    const res = await apiClient.get<Department[]>('/departments/public');
    return res.data;
  },
  getMe: async () => {
    const res = await apiClient.get<User>('/auth/me');
    return res.data;
  },
  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore errors on client logout
    }
  },
};

export const taskApi = {
  getTasks: async (params?: {
    search?: string;
    status?: string;
    priority?: string;
    department_id?: number;
    project_id?: number;
    assignee_id?: number;
    has_blocker?: boolean;
    limit?: number;
  }) => {
    const res = await apiClient.get<Task[]>('/tasks', { params });
    return res.data;
  },
  getTaskById: async (id: number) => {
    const res = await apiClient.get<Task>(`/tasks/${id}`);
    return res.data;
  },
  createTask: async (taskData: Partial<Task>) => {
    const res = await apiClient.post<Task>('/tasks', taskData);
    return res.data;
  },
  updateTask: async (id: number, taskData: Partial<Task>) => {
    const res = await apiClient.put<Task>(`/tasks/${id}`, taskData);
    return res.data;
  },
  aiPrioritizeTask: async (id: number) => {
    const res = await apiClient.post<Task>(`/tasks/${id}/ai-prioritize`);
    return res.data;
  },
  deleteTask: async (id: number) => {
    await apiClient.delete(`/tasks/${id}`);
  },
};

export const projectApi = {
  getProjects: async (department_id?: number) => {
    const res = await apiClient.get<Project[]>('/projects', { params: { department_id } });
    return res.data;
  },
  createProject: async (projData: Partial<Project>) => {
    const res = await apiClient.post<Project>('/projects', projData);
    return res.data;
  },
  updateProject: async (id: number, projData: Partial<Project>) => {
    const res = await apiClient.put<Project>(`/projects/${id}`, projData);
    return res.data;
  },
};

export const blockerApi = {
  getBlockers: async (params?: { status?: string; task_id?: number; severity?: string; department_id?: number }) => {
    const res = await apiClient.get<Blocker[]>('/blockers', { params });
    return res.data;
  },
  getBlockerById: async (id: number) => {
    const res = await apiClient.get<Blocker>(`/blockers/${id}`);
    return res.data;
  },
  getBlockerMetrics: async () => {
    const res = await apiClient.get<BlockerMetricsResponse>('/blockers/metrics');
    return res.data;
  },
  createBlocker: async (blockerData: Partial<Blocker>) => {
    const res = await apiClient.post<Blocker>('/blockers', blockerData);
    return res.data;
  },
  updateBlocker: async (id: number, blockerData: Partial<Blocker>) => {
    const res = await apiClient.patch<Blocker>(`/blockers/${id}`, blockerData);
    return res.data;
  },
  resolveBlocker: async (id: number, resolution: string) => {
    const res = await apiClient.post<Blocker>(`/blockers/${id}/resolve`, { resolution_notes: resolution, resolution });
    return res.data;
  },
  predictBlockers: async (taskId: number) => {
    const res = await apiClient.post<AIBlockerPredictionResult>(`/blockers/predict/${taskId}`);
    return res.data;
  },
};

export const analyticsApi = {
  getKPIs: async (department_id?: number) => {
    const res = await apiClient.get<KPIMetrics>('/analytics/kpis', { params: { department_id } });
    return res.data;
  },
};

export const reportApi = {
  downloadCSV: async (department_id?: number) => {
    const res = await apiClient.get('/reports/csv', {
      params: { department_id },
      responseType: 'blob'
    });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'streamage_tasks_report.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  downloadPDF: async (department_id?: number) => {
    const res = await apiClient.get('/reports/pdf', {
      params: { department_id },
      responseType: 'blob'
    });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'streamage_executive_kpi_report.pdf');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export const sopApi = {
  getSOPs: async (department_id?: number) => {
    const res = await apiClient.get<SOP[]>('/sops', { params: { department_id } });
    return res.data;
  },
  getSOPById: async (id: number) => {
    const res = await apiClient.get<SOP>(`/sops/${id}`);
    return res.data;
  },
  createSOP: async (sopData: Partial<SOP>) => {
    const res = await apiClient.post<SOP>('/sops', sopData);
    return res.data;
  },
  updateSOP: async (id: number, sopData: Partial<SOP>) => {
    const res = await apiClient.put<SOP>(`/sops/${id}`, sopData);
    return res.data;
  },
  optimizeSOP: async (id: number) => {
    const res = await apiClient.post<SOP>(`/sops/${id}/optimize`);
    return res.data;
  },
};

export const userApi = {
  getUsers: async (department_id?: number) => {
    const res = await apiClient.get<User[]>('/users', { params: { department_id } });
    return res.data;
  },
  getDepartments: async () => {
    const res = await apiClient.get<Department[]>('/departments');
    return res.data;
  },
  createDepartment: async (deptData: Partial<Department>) => {
    const res = await apiClient.post<Department>('/departments', deptData);
    return res.data;
  },
  updateUserRole: async (userId: number, role: string) => {
    const res = await apiClient.put<User>(`/users/${userId}`, { role });
    return res.data;
  },
  getNotifications: async () => {
    const res = await apiClient.get<any[]>('/notifications');
    return res.data;
  },
  markNotificationsRead: async () => {
    const res = await apiClient.post('/notifications/mark-read');
    return res.data;
  },
};
