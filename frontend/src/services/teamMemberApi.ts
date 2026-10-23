import { apiClient } from './apiClient';
import {
  TeamMemberTodayFocus,
  PersonalPerformanceStats,
  TaskChecklistItem
} from '../types';

export const teamMemberApi = {
  getTodayFocus: async (): Promise<TeamMemberTodayFocus> => {
    const res = await apiClient.get<TeamMemberTodayFocus>('/tasks/today-focus');
    return res.data;
  },

  getPersonalStats: async (): Promise<PersonalPerformanceStats> => {
    const res = await apiClient.get<PersonalPerformanceStats>('/tasks/personal-performance');
    return res.data;
  },

  getTaskExplanation: async (taskId: number): Promise<{
    task_id: number;
    task_code: string;
    title: string;
    urgency: string;
    impact: string;
    confidence: number;
    factors: string[];
    reasoning_summary: string;
  }> => {
    const res = await apiClient.get(`/tasks/${taskId}/explain`);
    return res.data;
  },

  getTaskSOPGuidance: async (taskId: number): Promise<{
    sop_id: number | null;
    sop_title: string;
    version: string;
    category: string;
    procedure_steps: { step: number; title: string; description: string }[];
    required_inputs: string[];
    expected_outputs: string[];
    common_mistakes: string[];
    escalation_instructions: string;
  }> => {
    const res = await apiClient.get(`/tasks/${taskId}/sop-guidance`);
    return res.data;
  },

  updateChecklist: async (taskId: number, checklist: TaskChecklistItem[]) => {
    const res = await apiClient.patch(`/tasks/${taskId}/checklist`, { checklist });
    return res.data;
  }
};
