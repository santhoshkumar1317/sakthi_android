import apiClient, { handleApiError } from './apiClient';

export interface User {
  id: number;
  firebaseId: string;
  email: string;
  name?: string;
  height?: number;
  weight?: number;
  cycleLength: number;
  periodLength: number;
  appMode: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserData {
  firebaseId: string;
  email: string;
  name?: string;
}

export interface UpdateProfileData {
  name?: string;
  height?: number;
  weight?: number;
  cycleLength?: number;
  periodLength?: number;
  appMode?: string;
}

// Create or get existing user
export const createOrGetUser = async (data: CreateUserData): Promise<User> => {
  try {
    const response = await apiClient.post('/api/user', data);
    return response.data.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

// Get user profile
export const getProfile = async (userId?: number): Promise<User> => {
  try {
    const endpoint = userId ? `/api/user/profile/${userId}` : '/api/user/profile';
    const response = await apiClient.get(endpoint);
    return response.data.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

// Update user profile
export const updateProfile = async (userId: number, data: UpdateProfileData): Promise<User> => {
  try {
    const response = await apiClient.put(`/api/user/profile/${userId}`, data);
    return response.data.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};
