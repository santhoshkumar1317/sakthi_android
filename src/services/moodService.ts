import apiClient, { handleApiError } from './apiClient';

export interface MoodLog {
  id: number;
  userId: number;
  mood: string;
  intensity: number;
  timestamp: string;
}

export interface LogMoodData {
  mood: string;
  intensity: number;
  notes?: string;
}

// Get mood logs
export const getMoodLogs = async (userId?: number): Promise<MoodLog[]> => {
  try {
    const response = await apiClient.get('/api/mood/logs');
    return response.data.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

// Log a mood
export const logMood = async (data: LogMoodData): Promise<MoodLog> => {
  try {
    const response = await apiClient.post('/api/mood/log', data);
    return response.data.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};
