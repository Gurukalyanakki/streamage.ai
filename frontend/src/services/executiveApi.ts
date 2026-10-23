import { apiClient } from './apiClient';
import { AIExecutiveBriefResponse, RiskRadarMatrixResponse } from '../types';

export const executiveApi = {
  getBrief: async (): Promise<AIExecutiveBriefResponse> => {
    const res = await apiClient.get<AIExecutiveBriefResponse>('/executive/brief');
    return res.data;
  },

  getRiskRadar: async (): Promise<RiskRadarMatrixResponse> => {
    const res = await apiClient.get<RiskRadarMatrixResponse>('/executive/risk-radar');
    return res.data;
  }
};
