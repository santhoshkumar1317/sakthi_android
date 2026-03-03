import axios, { AxiosInstance, AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { decrypt } from './cryptoUtils';
import { API_CONFIG } from '../config/config';


// API Configuration
const API_BASE_URL = API_CONFIG.BASE_URL;
const TIMEOUT = 10000; // 10 seconds

// AsyncStorage Keys
export const STORAGE_KEYS = {
  ONBOARDING_COMPLETE: '@sakthi_onboarding_complete',
  USER_DATA: '@sakthi_user_data',
  USER_ID: '@sakthi_user_id',
  FIREBASE_USER: '@sakthi_firebase_user',
  BIRTHDAY_CELEBRATED_YEAR: '@sakthi_birthday_celebrated_year',
  // Cache Keys
  CACHE_CYCLE_HISTORY: '@sakthi_cache_cycle_history',
  CACHE_CYCLE_ANALYSIS: '@sakthi_cache_cycle_analysis',
  CACHE_MOOD_LOGS: '@sakthi_cache_mood_logs',
  CACHE_MOOD_TRENDS: '@sakthi_cache_mood_trends',
  CACHE_FLOW_LOGS: '@sakthi_cache_flow_logs',
  CACHE_SOS_CONTACTS: '@sakthi_cache_sos_contacts',
  CACHE_PROFILE: '@sakthi_cache_profile',
  CACHE_SYMPTOM_LOGS: '@sakthi_cache_symptom_logs',
  CACHE_FERTILITY: '@sakthi_cache_fertility',
  CACHE_NOTIFICATIONS: '@sakthi_cache_notifications',
  CACHE_HEAVY_DAY_PATTERNS: '@sakthi_heavy_day_patterns',
  CACHE_DAILY_FLOW: '@sakthi_daily_flow_map',
  STATIC_ANCHOR_DATE: '@sakthi_static_anchor_date',
  STATIC_CYCLES: '@sakthi_static_cycles',
};

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    // 1. Handle Decryption if the response is encrypted
    if (response.data && response.data.encryptedPayload) {
      try {
        const decryptedStr = decrypt(response.data.encryptedPayload);
        if (decryptedStr) {
          response.data = JSON.parse(decryptedStr);
          console.log(`[Decryption] Decrypted response for ${response.config.url}`);
        }
      } catch (error) {
        console.error('[Decryption] Response decryption failed:', error);
      }
    }

    console.log(`API Response: ${response.config.url} - ${response.status}`);
    return response;
  },
  (error: AxiosError) => {
    if (error.response) {
      console.error('API Error Response:', error.response.status, error.response.data);
    } else if (error.request) {
      console.error('API No Response:', error.message);
    } else {
      console.error('API Error:', error.message);
    }
    return Promise.reject(error);
  }
);

// Error handling helper
const handleApiError = (error: any): string => {
  if (error.response) {
    return error.response.data?.message || 'Server error occurred';
  } else if (error.request) {
    return 'Network error. Please check your connection.';
  } else {
    return 'An unexpected error occurred';
  }
};

// ============================================
// STORAGE HELPERS
// ============================================

export const storage = {
  // Onboarding
  setOnboardingComplete: async (): Promise<void> => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETE, 'true');
    } catch (error) {
      console.error('Error setting onboarding complete:', error);
    }
  },

  isOnboardingComplete: async (): Promise<boolean> => {
    try {
      const value = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETE);
      return value === 'true';
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      return false;
    }
  },

  // User Data
  setUser: async (user: any): Promise<void> => {
    try {
      if (!user) {
        console.warn('Attempted to save null/undefined user data');
        return;
      }
      await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(user));
      if (user.id) {
        await AsyncStorage.setItem(STORAGE_KEYS.USER_ID, user.id.toString());
      }
    } catch (error) {
      console.error('Error saving user data:', error);
    }
  },

  getUser: async (): Promise<any | null> => {
    try {
      const userData = await AsyncStorage.getItem(STORAGE_KEYS.USER_DATA);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error getting user data:', error);
      return null;
    }
  },

  getUserId: async (): Promise<number | null> => {
    try {
      const userId = await AsyncStorage.getItem(STORAGE_KEYS.USER_ID);
      // Return a default Guest ID (123) if no user is logged in
      return userId ? parseInt(userId, 10) : 123;
    } catch (error) {
      console.error('Error getting user ID:', error);
      return 123;
    }
  },

  // Firebase User
  setFirebaseUser: async (firebaseUser: any): Promise<void> => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.FIREBASE_USER, JSON.stringify(firebaseUser));
    } catch (error) {
      console.error('Error saving Firebase user:', error);
    }
  },

  getFirebaseUser: async (): Promise<any | null> => {
    try {
      const firebaseUser = await AsyncStorage.getItem(STORAGE_KEYS.FIREBASE_USER);
      return firebaseUser ? JSON.parse(firebaseUser) : null;
    } catch (error) {
      console.error('Error getting Firebase user:', error);
      return null;
    }
  },

  // Birthday Celebration
  setBirthdayCelebratedYear: async (year: string): Promise<void> => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.BIRTHDAY_CELEBRATED_YEAR, year);
    } catch (error) {
      console.error('Error saving birthday celebrated year:', error);
    }
  },

  getBirthdayCelebratedYear: async (): Promise<string | null> => {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.BIRTHDAY_CELEBRATED_YEAR);
    } catch (error) {
      console.error('Error getting birthday celebrated year:', error);
      return null;
    }
  },

  // Clear all data
  clearAllData: async (): Promise<void> => {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.USER_DATA,
        STORAGE_KEYS.USER_ID,
        STORAGE_KEYS.FIREBASE_USER,
        STORAGE_KEYS.CACHE_CYCLE_HISTORY,
        STORAGE_KEYS.CACHE_CYCLE_ANALYSIS,
        STORAGE_KEYS.CACHE_MOOD_LOGS,
        STORAGE_KEYS.CACHE_MOOD_TRENDS,
        STORAGE_KEYS.CACHE_FLOW_LOGS,
        STORAGE_KEYS.CACHE_SOS_CONTACTS,
        STORAGE_KEYS.CACHE_PROFILE
      ]);
      console.log('All app data cleared');
    } catch (error) {
      console.error('Error clearing data:', error);
    }
  },
};

// ============================================
// GENERIC CACHE HELPER
// ============================================
const getWithCache = async (
  apiCall: () => Promise<any>,
  cacheKey: string,
  fallbackToCacheOnError: boolean = true
) => {
  try {
    // 1. Try Network
    const responseData = await apiCall();

    // 2. Save to Cache
    if (responseData) {
      await AsyncStorage.setItem(cacheKey, JSON.stringify(responseData));
    }

    return responseData;
  } catch (error) {
    if (fallbackToCacheOnError) {
      console.warn(`API failed for ${cacheKey}, trying cache...`);
      try {
        const cachedData = await AsyncStorage.getItem(cacheKey);
        if (cachedData) {
          console.log(`[Cache Hit] Serving cached data for ${cacheKey}`);
          return JSON.parse(cachedData);
        }
      } catch (cacheError) {
        console.error(`Cache read failed for ${cacheKey}`, cacheError);
      }
    }
    // If we reach here, both network and cache failed (or cache empty)
    throw error;
  }
};

// ============================================
// API FUNCTIONS
// ============================================

export const api = {
  // ==================== USER ====================

  // Create or get existing user
  createOrGetUser: async (data: {
    firebaseId: string;
    email: string;
    name?: string;
  }) => {
    const response = await apiClient.post('/api/user', data);
    return response.data.data;
  },

  // Get user profile
  getProfile: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    return getWithCache(
      async () => {
        const response = await apiClient.get(`/api/user/profile/${uId}`);
        return response.data.data;
      },
      STORAGE_KEYS.CACHE_PROFILE
    ).catch(err => null); // Return null if everything fails
  },

  // Update user profile
  updateProfile: async (userId: number, data: any) => {
    try {
      const response = await apiClient.put(`/api/user/profile/${userId}`, data);
      return response.data.data;
    } catch (error) {
      console.error('API updateProfile failed');
      return null;
    }
  },

  // ==================== CYCLE ====================

  // Get cycle history
  getCycleHistory: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    return getWithCache(
      async () => {
        const response = await apiClient.get(`/api/cycle/history/${uId}`);
        return response.data.data || [];
      },
      STORAGE_KEYS.CACHE_CYCLE_HISTORY
    ).catch(err => []); // Return empty array if everything fails
  },

  // Log a new period
  logPeriod: async (data: {
    startDate: string;
    endDate?: string;
    intensity?: string;
    notes?: string;
    userId?: number;
  }) => {
    try {
      const uId = data.userId || await storage.getUserId();
      const payload = { ...data, userId: uId };
      const response = await apiClient.post('/api/cycle/log', payload);
      return response.data.data;
    } catch (error) {
      console.error('API logPeriod failed', error);
      throw error; // Let UI handle the error
    }
  },

  // Delete a period cycle from backend + cache
  deleteCycle: async (cycleId: number | string) => {
    // 1. Call backend to delete from DB
    try {
      await apiClient.delete(`/api/cycle/${cycleId}`);
    } catch (err) {
      console.warn('[deleteCycle] Backend delete failed, removing from cache only', err);
    }
    // 2. Also remove from local cache so UI stays consistent
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.CACHE_CYCLE_HISTORY);
      if (raw) {
        const cached = JSON.parse(raw);
        const filtered = Array.isArray(cached)
          ? cached.filter((c: any) => String(c.id) !== String(cycleId))
          : cached;
        await AsyncStorage.setItem(STORAGE_KEYS.CACHE_CYCLE_HISTORY, JSON.stringify(filtered));
      }

      // Clear analysis and fertility caches since they depend on cycle history
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.CACHE_CYCLE_ANALYSIS,
        STORAGE_KEYS.CACHE_FERTILITY
      ]);
    } catch (_) { }
  },

  // ==================== MOOD ====================

  // Get mood logs
  getMoodLogs: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    return getWithCache(
      async () => {
        const response = await apiClient.get(`/api/mood/logs/${uId}`);
        return response.data.data;
      },
      STORAGE_KEYS.CACHE_MOOD_LOGS
    ).catch(err => []);
  },

  // Log a mood
  logMood: async (data: {
    mood: string;
    intensity: number;
    notes?: string;
    userId?: number;
    date?: string;
  }) => {
    try {
      const uId = data.userId || await storage.getUserId();
      const payload = { ...data, userId: uId };
      const response = await apiClient.post('/api/mood/log', payload);
      return response.data.data;
    } catch (error) {
      console.error('API logMood failed', error);
      throw error;
    }
  },

  // Update a mood log
  updateMoodLog: async (logId: number, data: { mood?: string; intensity?: number }) => {
    try {
      const response = await apiClient.put(`/api/mood/log/${logId}`, data);
      return response.data.data;
    } catch (error) {
      console.error('API updateMoodLog failed', error);
      throw error;
    }
  },

  // Delete a mood log
  deleteMoodLog: async (logId: number) => {
    try {
      const response = await apiClient.delete(`/api/mood/log/${logId}`);
      return response.data;
    } catch (error) {
      console.error('API deleteMoodLog failed', error);
      throw error;
    }
  },

  // ==================== ANALYSIS ====================

  // Get cycle analysis
  getCycleAnalysis: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    return getWithCache(
      async () => {
        const response = await apiClient.get(`/api/analysis/cycle/${uId}`);
        return response.data.data;
      },
      STORAGE_KEYS.CACHE_CYCLE_ANALYSIS
    ).catch(err => null); // Return null instead of mock
  },

  // Get mood trends
  getMoodTrends: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    return getWithCache(
      async () => {
        const response = await apiClient.get(`/api/analysis/mood/${uId}`);
        return response.data.data;
      },
      STORAGE_KEYS.CACHE_MOOD_TRENDS
    ).catch(err => ({ moodScores: [] }));
  },

  // ==================== FLOW ====================

  // Log daily flow
  logFlow: async (data: {
    userId?: number;
    date: string;
    flow: string;
    shade?: string;
  }) => {
    const uId = data.userId || await storage.getUserId();
    const response = await apiClient.post('/api/flow/log', { ...data, userId: uId });
    return response.data.data;
  },

  // Get flow logs
  getFlowLogs: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    return getWithCache(
      async () => {
        const response = await apiClient.get(`/api/flow/history/${uId}`);
        return response.data.data;
      },
      STORAGE_KEYS.CACHE_FLOW_LOGS
    ).catch(err => []);
  },

  // ==================== SOS ====================

  // Get SOS contacts
  getSOSContacts: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    return getWithCache(
      async () => {
        const response = await apiClient.get(`/api/sos/contacts/${uId}`);
        return response.data.data;
      },
      STORAGE_KEYS.CACHE_SOS_CONTACTS
    ).catch(err => []);
  },

  // Add SOS contact
  addSOSContact: async (data: {
    userId?: number;
    name: string;
    phoneNumber: string;
    relation: string;
  }) => {
    const uId = data.userId || await storage.getUserId();
    const response = await apiClient.post('/api/sos/contact', { ...data, userId: uId });
    return response.data.data;
  },

  // Update SOS contact
  updateSOSContact: async (contactId: number, data: {
    name?: string;
    phoneNumber?: string;
    relation?: string;
  }) => {
    const response = await apiClient.put(`/api/sos/contact/${contactId}`, data);
    return response.data.data;
  },

  // ==================== SYMPTOM ====================

  // Log a symptom
  logSymptom: async (data: {
    userId?: number;
    date: string;
    symptom: string;
    severity?: number;
    notes?: string;
  }) => {
    const uId = data.userId || await storage.getUserId();
    const response = await apiClient.post('/api/symptom/log', { ...data, userId: uId });
    return response.data.data;
  },

  // Get all symptom logs
  getSymptomLogs: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    return getWithCache(
      async () => {
        const response = await apiClient.get(`/api/symptom/logs/${uId}`);
        return response.data.data;
      },
      STORAGE_KEYS.CACHE_SYMPTOM_LOGS
    ).catch(err => []);
  },

  // Get symptoms for a specific date
  getSymptomsByDate: async (userId: number, date: string) => {
    try {
      const response = await apiClient.get(`/api/symptom/date/${userId}/${date}`);
      return response.data.data || [];
    } catch (error) {
      console.error('API getSymptomsByDate failed');
      return [];
    }
  },

  // ==================== FERTILITY ====================

  // Get fertility window
  getFertilityWindow: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    return getWithCache(
      async () => {
        const response = await apiClient.get(`/api/fertility/${uId}`);
        return response.data.data;
      },
      STORAGE_KEYS.CACHE_FERTILITY
    ).catch(err => null);
  },

  // ==================== EXTENDED ANALYSIS ====================

  // Get symptom trends
  getSymptomTrends: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    try {
      const response = await apiClient.get(`/api/analysis/symptom/${uId}`);
      return response.data.data;
    } catch (error) {
      console.error('API getSymptomTrends failed');
      return null;
    }
  },

  // Get health score
  getHealthScore: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    try {
      const response = await apiClient.get(`/api/analysis/health-score/${uId}`);
      return response.data.data;
    } catch (error) {
      console.error('API getHealthScore failed');
      return null;
    }
  },

  // Get PCOS risk assessment
  getPCOSRisk: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    try {
      const response = await apiClient.get(`/api/analysis/pcos-risk/${uId}`);
      return response.data.data;
    } catch (error) {
      console.error('API getPCOSRisk failed');
      return null;
    }
  },

  // ==================== NOTIFICATIONS ====================

  // Get notifications from API
  getNotifications: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    return getWithCache(
      async () => {
        const response = await apiClient.get(`/api/notifications/${uId}`);
        return response.data.data;
      },
      STORAGE_KEYS.CACHE_NOTIFICATIONS
    ).catch(err => []);
  },

  // Mark notification as read
  markNotificationRead: async (notificationId: number) => {
    try {
      const response = await apiClient.patch(`/api/notifications/read/${notificationId}`);
      return response.data;
    } catch (error) {
      console.error('API markNotificationRead failed');
      return null;
    }
  },

  // Create a notification (for testing or admin)
  createNotification: async (data: {
    userId?: number;
    type: string;
    title: string;
    message: string;
  }) => {
    try {
      const uId = data.userId || await storage.getUserId();
      const response = await apiClient.post('/api/notifications', { ...data, userId: uId });
      return response.data.data;
    } catch (error) {
      console.error('API createNotification failed');
      return null;
    }
  },

  // ==================== HEALTH REPORT ====================

  // Get health report
  getHealthReport: async (userId?: number) => {
    const uId = userId || await storage.getUserId();
    try {
      const response = await apiClient.get(`/api/health-report/${uId}`);
      return response.data.data;
    } catch (error) {
      console.error('API getHealthReport failed');
      return null;
    }
  },
};

export default api;
