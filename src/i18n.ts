// src/i18n.ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import HttpApi from 'i18next-http-backend';
// We are removing the LanguageDetector to force our choice.

i18n
  .use(HttpApi)
  // .use(LanguageDetector) // <-- REMOVED THIS LINE
  .use(initReactI18next)
  .init({
    lng: 'ar', // <-- ADDED THIS LINE TO FORCE ARABIC
    supportedLngs: ['ar', 'en'],
    fallbackLng: 'ar',
    debug: false,
    
    // The detection options are no longer needed
    // detection: { ... },

    backend: {
      loadPath: '/locales/{{lng}}/translation.json',
    },

    interpolation: {
      escapeValue: false, 
    },
  });

export default i18n;