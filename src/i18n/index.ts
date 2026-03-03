import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as RNLocalize from 'react-native-localize';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LANGUAGE_KEY = '@sakthi_language';

const resources = {
  en: { translation: require('./locales/en.json') },
  ta: { translation: require('./locales/ta.json') },
};

// Custom Language Detector
const languageDetector: any = {
  type: 'languageDetector',
  async: true,
  detect: async (callback: (lang: string) => void) => {
    try {
      const savedLanguage = await AsyncStorage.getItem(LANGUAGE_KEY);
      if (savedLanguage) {
        return callback(savedLanguage);
      }
      
      const bestLanguage = RNLocalize.findBestLanguageTag(['en', 'ta']);
      if (bestLanguage) {
        return callback(bestLanguage.languageTag);
      }
      
      return callback('en');
    } catch (error) {
      callback('en');
    }
  },
  init: () => {},
  cacheUserLanguage: async (language: string) => {
    try {
      await AsyncStorage.setItem(LANGUAGE_KEY, language);
    } catch (error) {
      console.log('Error caching language:', error);
    }
  },
};

i18n
  .use(languageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    }
  });


/**
 * Dynamically loads and adds a new language to the i18n instance.
 * In Phase 2, this will fetch from a remote URL instead of a local require.
 */
export const addLanguageAtRuntime = async (langCode: string, translationData?: any) => {
  if (i18n.hasResourceBundle(langCode, 'translation')) return;

  try {
    // Phase 1: Local placeholder / Mock remote fetch
    const data = translationData || {}; 
    i18n.addResourceBundle(langCode, 'translation', data, true, true);
    console.log(`Resource for ${langCode} added successfully.`);
  } catch (error) {
    console.error(`Failed to load language: ${langCode}`, error);
  }
};

export default i18n;

