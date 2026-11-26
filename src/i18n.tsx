import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {readStore, writeStore} from './storage';

export type Lang = 'zh' | 'en';

/**
 * Language registry — add a new language here (with its flag key from
 * header.css) and the header toggle picks it up automatically.
 */
export const LANGUAGES: {id: Lang; label: string; flag: string}[] = [
  {id: 'zh', label: '中文', flag: 'cn'},
  {id: 'en', label: 'EN', flag: 'us'},
];

/** A bilingual string pair. */
export type Bi = {zh: string; en: string};

const LANG_KEY = 'kuibu.lang';

function detectLang(): Lang {
  const saved = readStore(LANG_KEY);
  // Default to Chinese — the audience is primary-school kids learning 语文.
  // Visitors can switch to English with the header toggle.
  return saved === 'en' ? 'en' : 'zh';
}

type I18nValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** Pick the current language from a bilingual pair. */
  t: (s: Bi) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({children}: {children: ReactNode}) {
  const [lang, setLang] = useState<Lang>(detectLang);

  useEffect(() => {
    writeStore(LANG_KEY, lang);
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  }, [lang]);

  const value: I18nValue = {lang, setLang, t: (s) => s[lang]};
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
