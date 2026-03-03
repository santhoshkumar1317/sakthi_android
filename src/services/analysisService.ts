import apiClient, { handleApiError } from './apiClient';

export interface CycleAnalysis {
  avgCycleLength: number;
  avgPeriodLength: number;
  cycleVariation: number;
  status: string;
  variationStatus: string;
}

export interface MoodTrend {
  mood: string;
  count: number;
  avgIntensity: number;
}

// Get cycle analysis
export const getCycleAnalysis = async (userId?: number): Promise<CycleAnalysis> => {
  try {
    const endpoint = userId ? `/api/analysis/cycle/${userId}` : '/api/analysis/cycle';
    const response = await apiClient.get(endpoint);
    return response.data.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

// Get mood trends
export const getMoodTrends = async (userId?: number): Promise<MoodTrend[]> => {
  try {
    const endpoint = userId ? `/api/analysis/mood/${userId}` : '/api/analysis/mood';
    const response = await apiClient.get(endpoint);
    return response.data.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};
