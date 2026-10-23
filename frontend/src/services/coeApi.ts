import { apiClient } from './apiClient';
import {
  COEExecutiveOverviewResponse,
  OperationalHealthResponse,
  Organization,
  SLAPolicy,
  AIConfiguration,
  AIRecommendationRecord,
  AuditLog
} from '../types';

export const coeApi = {
  getOverview: async (): Promise<COEExecutiveOverviewResponse> => {
    const res = await apiClient.get<COEExecutiveOverviewResponse>('/coe/overview');
    return res.data;
  },

  getOperationalHealth: async (departmentId?: number): Promise<OperationalHealthResponse> => {
    const params = departmentId ? { department_id: departmentId } : {};
    const res = await apiClient.get<OperationalHealthResponse>('/coe/health', { params });
    return res.data;
  },

  getOrganization: async (): Promise<Organization> => {
    const res = await apiClient.get<Organization>('/coe/organization');
    return res.data;
  },

  updateOrganization: async (data: Partial<Organization>): Promise<Organization> => {
    const res = await apiClient.patch<Organization>('/coe/organization', data);
    return res.data;
  },

  getSLAPolicies: async (departmentId?: number): Promise<SLAPolicy[]> => {
    const params = departmentId ? { department_id: departmentId } : {};
    const res = await apiClient.get<SLAPolicy[]>('/coe/sla-policies', { params });
    return res.data;
  },

  createSLAPolicy: async (data: Partial<SLAPolicy>): Promise<SLAPolicy> => {
    const res = await apiClient.post<SLAPolicy>('/coe/sla-policies', data);
    return res.data;
  },

  updateSLAPolicy: async (id: number, data: Partial<SLAPolicy>): Promise<SLAPolicy> => {
    const res = await apiClient.patch<SLAPolicy>(`/coe/sla-policies/${id}`, data);
    return res.data;
  },

  getAIConfig: async (): Promise<AIConfiguration> => {
    const res = await apiClient.get<AIConfiguration>('/coe/ai-config');
    return res.data;
  },

  updateAIConfig: async (data: Partial<AIConfiguration>): Promise<AIConfiguration> => {
    const res = await apiClient.patch<AIConfiguration>('/coe/ai-config', data);
    return res.data;
  },

  getAIRecommendations: async (status?: string): Promise<AIRecommendationRecord[]> => {
    const params = status ? { status } : {};
    const res = await apiClient.get<AIRecommendationRecord[]>('/coe/ai-recommendations', { params });
    return res.data;
  },

  reviewAIRecommendation: async (id: number, action: 'accept' | 'reject' | 'apply', review_notes?: string) => {
    const res = await apiClient.post(`/coe/ai-recommendations/${id}/action`, { action, review_notes });
    return res.data;
  },

  getAuditLogs: async (limit: number = 100): Promise<AuditLog[]> => {
    const res = await apiClient.get<AuditLog[]>('/coe/audit-logs', { params: { limit } });
    return res.data;
  }
};
