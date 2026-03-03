import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../config/config';

// Onboarding
export const setOnboardingComplete = async (): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETE, 'true');
  } catch (error) {
    console.error('Error setting onboarding complete:', error);
  }
};

export const isOnboardingComplete = async (): Promise<boolean> => {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETE);
    return value === 'true';
  } catch (error) {
    console.error('Error checking onboarding status:', error);
    return false;
  }
};

// User Data
export const setUser = async (user: any): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(user));
    if (user.id) {
      await AsyncStorage.setItem(STORAGE_KEYS.USER_ID, user.id.toString());
    }
  } catch (error) {
    console.error('Error saving user data:', error);
  }
};

export const getUser = async (): Promise<any | null> => {
  try {
    const userData = await AsyncStorage.getItem(STORAGE_KEYS.USER_DATA);
    return userData ? JSON.parse(userData) : null;
  } catch (error) {
    console.error('Error getting user data:', error);
    return null;
  }
};

export const getUserId = async (): Promise<number | null> => {
  try {
    const userId = await AsyncStorage.getItem(STORAGE_KEYS.USER_ID);
    return userId ? parseInt(userId, 10) : null;
  } catch (error) {
    console.error('Error getting user ID:', error);
    return null;
  }
};

// Firebase User
export const setFirebaseUser = async (firebaseUser: any): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.FIREBASE_USER, JSON.stringify(firebaseUser));
  } catch (error) {
    console.error('Error saving Firebase user:', error);
  }
};

export const getFirebaseUser = async (): Promise<any | null> => {
  try {
    const firebaseUser = await AsyncStorage.getItem(STORAGE_KEYS.FIREBASE_USER);
    return firebaseUser ? JSON.parse(firebaseUser) : null;
  } catch (error) {
    console.error('Error getting Firebase user:', error);
    return null;
  }
};

// Clear all data
export const clearAllData = async (): Promise<void> => {
  try {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.ONBOARDING_COMPLETE,
      STORAGE_KEYS.USER_DATA,
      STORAGE_KEYS.USER_ID,
      STORAGE_KEYS.FIREBASE_USER,
    ]);
    console.log('All app data cleared');
  } catch (error) {
    console.error('Error clearing data:', error);
  }
};
