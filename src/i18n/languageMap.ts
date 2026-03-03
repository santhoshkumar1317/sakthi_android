/**
 * languageMap.ts
 * A registry of all available languages in the system.
 * This allows us to scale to 100+ languages without importing everything in one place.
 */

export interface LanguageInfo {
  code: string;
  name: string;
  nativeName: string;
  isRTL?: boolean;
}

export const availableLanguages: LanguageInfo[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  // ... this can easily scale to 100+
];

export const getLanguageInfo = (code: string) => 
  availableLanguages.find(lang => lang.code === code) || availableLanguages[0];
