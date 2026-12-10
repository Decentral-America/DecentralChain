import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { logWarn } from '@/lib/error-logger';
import { type Language, type LanguageContextValue } from '@/types';
import { translations } from '../utils/translations';

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

type Translate = LanguageContextValue['t'];

function translate(
  language: Language,
  key: string,
  params?: Record<string, string | number>,
): string {
  const message = translations[language]?.[key] || translations.en[key] || key;
  if (!params) return message;

  return Object.entries(params).reduce((acc, [paramKey, value]) => {
    return acc.replaceAll(`{${paramKey}}`, String(value));
  }, message);
}

const englishT: Translate = (key, params) => translate('en', key, params);

export const LanguageProvider = ({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement => {
  // Always start with 'en' on the server. Reading localStorage in the
  // useState initializer causes React #418: the server renders English but
  // the client hydrates in Spanish (or vice versa), mismatching every
  // translated string. The useEffect below syncs to the stored preference
  // after hydration — same pattern as ClientTimeAgo / ClientNumber.
  const [language, setLanguage] = useState<Language>('en');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('language');
      if (stored === 'es') setLanguage('es');
    } catch (error) {
      logWarn('localStorage not available', { error });
    }
  }, []);

  const changeLanguage = (lang: Language): void => {
    setLanguage(lang);
    // Safe localStorage access
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('language', lang);
      } catch (error) {
        logWarn('localStorage not available', { error });
      }
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Stable per language, so it is safe in hook dependency lists.
  const t = useCallback<Translate>((key, params) => translate(language, key, params), [language]);

  return (
    <LanguageContext.Provider value={{ changeLanguage, language, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextValue => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

/**
 * Translator for shared components that may render outside the provider (error screens,
 * isolated tests): falls back to English there instead of throwing like useLanguage.
 */
export const useT = (): Translate => useContext(LanguageContext)?.t ?? englishT;

export const useLanguageCode = (): Language => useContext(LanguageContext)?.language ?? 'en';
