// API Configuration
export const API_CONFIG = {
  BASE_URL: 'https://sakthi-app.realyai.io',
  TIMEOUT: 10000, // 10 seconds
  HEADERS: {
    'Content-Type': 'application/json',
  },
};

export const CRYPTO_CONFIG = {
  SECRET_KEY: 'sakthi_harmony_e2e_secret_key_32', // Must match backend exactly
};

// AsyncStorage Keys
export const STORAGE_KEYS = {
  ONBOARDING_COMPLETE: '@sakthi_onboarding_complete',
  USER_DATA: '@sakthi_user_data',
  USER_ID: '@sakthi_user_id',
  FIREBASE_USER: '@sakthi_firebase_user',
};
