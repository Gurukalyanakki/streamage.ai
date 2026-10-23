import { apiClient } from './apiClient';
import { Task, Project } from '../types';

export interface ChecklistItem {
  id: number;
  user_id: number;
  title: string;
  completed: boolean;
  task_id?: number | null;
  project_id?: number | null;
  position: number;
  created_at: string;
  updated_at: string;
  task?: Task | null;
  project?: Project | null;
}

export interface ChecklistItemCreateData {
  title: string;
  task_id?: number | null;
  project_id?: number | null;
  position?: number;
}

export interface ChecklistConvertToTaskData {
  project_id?: number | null;
  department_id?: number | null;
  priority?: string;
  assignee_id?: number | null;
  sla_due_date?: string | null;
  description?: string | null;
  estimated_hours?: number;
}

export const checklistApi = {
  // Personal Checklist
  getPersonalChecklist: async (): Promise<ChecklistItem[]> => {
    const res = await apiClient.get<ChecklistItem[]>('/checklists');
    return res.data;
  },

  createPersonalItem: async (data: ChecklistItemCreateData): Promise<ChecklistItem> => {
    const res = await apiClient.post<ChecklistItem>('/checklists', data);
    return res.data;
  },

  updateItem: async (id: number, data: Partial<ChecklistItem>): Promise<ChecklistItem> => {
    const res = await apiClient.patch<ChecklistItem>(`/checklists/${id}`, data);
    return res.data;
  },

  toggleItem: async (id: number): Promise<ChecklistItem> => {
    const res = await apiClient.post<ChecklistItem>(`/checklists/${id}/toggle`);
    return res.data;
  },

  deleteItem: async (id: number): Promise<void> => {
    await apiClient.delete(`/checklists/${id}`);
  },

  linkTask: async (id: number, taskId: number): Promise<ChecklistItem> => {
    const res = await apiClient.post<ChecklistItem>(`/checklists/${id}/link-task`, { task_id: taskId });
    return res.data;
  },

  convertToTask: async (id: number, data: ChecklistConvertToTaskData = {}): Promise<ChecklistItem> => {
    const res = await apiClient.post<ChecklistItem>(`/checklists/${id}/convert-to-task`, data);
    return res.data;
  },

  // Project Checklist
  getProjectChecklist: async (projectId: number): Promise<ChecklistItem[]> => {
    const res = await apiClient.get<ChecklistItem[]>(`/projects/${projectId}/checklist`);
    return res.data;
  },

  createProjectItem: async (projectId: number, data: ChecklistItemCreateData): Promise<ChecklistItem> => {
    const res = await apiClient.post<ChecklistItem>(`/projects/${projectId}/checklist`, data);
    return res.data;
  }
};
