'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '@/lib/i18n/translations';

const STORAGE_KEY = 'devsync_locale';
const LocaleContext = createContext(null);

export function LocaleProvider({ children }) {
  const [locale, setLocaleState] = useState('ja');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'ja') {
      setLocaleState(stored);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = locale === 'en' ? 'en' : 'ja';
    localStorage.setItem(STORAGE_KEY, locale);
  }, [locale, ready]);

  const setLocale = useCallback((next) => {
    if (next === 'en' || next === 'ja') setLocaleState(next);
  }, []);

  const t = useCallback((key) => {
    return translations[locale]?.[key] ?? translations.ja[key] ?? key;
  }, [locale]);

  const value = useMemo(() => ({
    locale,
    setLocale,
    t,
    isEnglish: locale === 'en',
  }), [locale, setLocale, t]);

  return (
    <LocaleContext.Provider value={value}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocale must be used within LocaleProvider');
  }
  return ctx;
}
