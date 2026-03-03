import axios, { AxiosInstance, AxiosError } from 'axios';
import { API_CONFIG } from '../config/config';
import { encryptAllValues, decryptAllValues } from '../utils/cryptoUtils';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: API_CONFIG.HEADERS,
});

// Request interceptor - handle field-level encryption
apiClient.interceptors.request.use(
  (config) => {
    // Encrypt all values in the payload before sending
    if (config.data && config.method !== 'get') {
      console.log(`[Encryption] Encrypting fields for ${config.method?.toUpperCase()} ${config.url}`);
      config.data = encryptAllValues(config.data);
    }
    
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor - handle field-level decryption
apiClient.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.config.url} - ${response.status}`);
    
    // Decrypt all values in the response data
    if (response.data) {
      console.log(`[Encryption] Decrypting fields for ${response.config.url}`);
      response.data = decryptAllValues(response.data);
    }
    
    return response;
  },
  (error: AxiosError) => {
    if (error.response) {
      // Server responded with error (decrypted if possible)
      const data = decryptAllValues(error.response.data);
      console.error('API Error Response:', error.response.status, data);
    } else if (error.request) {
      // Request made but no response
      console.error('API No Response:', error.message);
    } else {
      // Something else happened
      console.error('API Error:', error.message);
    }
    return Promise.reject(error);
  }
);

export default apiClient;

// Error handling helper
export const handleApiError = (error: any): string => {
  if (error.response) {
    return error.response.data?.message || 'Server error occurred';
  } else if (error.request) {
    return 'Network error. Please check your connection.';
  } else {
    return 'An unexpected error occurred';
  }
};
