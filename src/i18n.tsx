import {
  createContext,
  useContext,
  useEffect,
  type ReactNode,
} from 'react';

export type Lang = 'zh' | 'en';

/**
 * Language registry — add a new language here (with its URL path prefix and
 * flag key from header.css) and the header toggle, routing and prerendering
 * pick it up automatically.
 *
 * The URL decides the language (SEO: every language is its own set of
 * indexable URLs):
 * - zh (default): bare paths — '/', '/math', ...
 * - en: prefixed paths — '/en', '/en/math', ...
 */
export const LANGUAGES: {id: Lang; label: string; flag: string; prefix: string}[] = [
  {id: 'zh', label: '中文', flag: 'cn', prefix: ''},
  {id: 'en', label: 'English', flag: 'us', prefix: '/en'},
];

/** Prefixes that map a pathname to a language (longest first). */
export const LANG_PREFIXES = LANGUAGES.map((l) => l.prefix)
  .filter((p) => p)
  .sort((a, b) => b.length - a.length);

/** The language for a pathname, from its path prefix. */
export function langFromPath(pathname: string): Lang {
  for (const p of LANG_PREFIXES) {
    if (pathname === p || pathname.startsWith(p + '/')) {
      return LANGUAGES.find((l) => l.prefix === p)!.id;
    }
  }
  return 'zh';
}

/**
 * The pathname for `to` on the same page: strip the current language
 * prefix, then apply the target one ('/'-safe).
 */
export function localizedPath(pathname: string, to: Lang): string {
  let bare = pathname.replace(/\/+$/, '') || '/';
  for (const p of LANG_PREFIXES) {
    if (bare === p || bare.startsWith(p + '/')) {
      bare = bare.slice(p.length) || '/';
      break;
    }
  }
  const prefix = LANGUAGES.find((l) => l.id === to)!.prefix;
  if (!prefix) return bare;
  return bare === '/' ? prefix : prefix + bare;
}

/** A bilingual string pair. */
export type Bi = {zh: string; en: string};

type I18nValue = {
  lang: Lang;
  /** Pick the current language from a bilingual pair. */
  t: (s: Bi) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

/**
 * Controlled by App: `lang` comes from the URL (via the parsed route), so a
 * shared URL always shows the same language and every language has its own
 * indexable path.
 */
export function I18nProvider({lang, children}: {lang: Lang; children: ReactNode}) {
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  }, [lang]);

  const value: I18nValue = {lang, t: (s) => s[lang]};
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
