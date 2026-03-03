import apiClient, { handleApiError } from './apiClient';

export interface Cycle {
  id: number;
  userId: number;
  startDate: string;
  endDate?: string;
  notes?: string;
  createdAt: string;
}

export interface LogPeriodData {
  startDate: string;
  endDate?: string;
  intensity?: string;
  notes?: string;
}

// Get cycle history
export const getCycleHistory = async (userId?: number): Promise<Cycle[]> => {
  try {
    const response = await apiClient.get('/api/cycle/history');
    return response.data.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

// Log a new period
export const logPeriod = async (data: LogPeriodData): Promise<Cycle> => {
  try {
    const response = await apiClient.post('/api/cycle/log', data);
    return response.data.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};
