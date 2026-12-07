export const LOCALES = ['en', 'fr', 'ja'] as const;

export type Locale = (typeof LOCALES)[number];

export interface LocaleMeta {
  code: Locale;
  /** Native name, shown in the language picker. */
  label: string;
  /** English name, useful for screen readers when the native name is ambiguous. */
  englishLabel: string;
  htmlLang: string;
  dir: 'ltr' | 'rtl';
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  en: { code: 'en', label: 'English', englishLabel: 'English', htmlLang: 'en', dir: 'ltr' },
  fr: { code: 'fr', label: 'Français', englishLabel: 'French', htmlLang: 'fr', dir: 'ltr' },
  ja: { code: 'ja', label: '日本語', englishLabel: 'Japanese', htmlLang: 'ja', dir: 'ltr' },
};

export const DEFAULT_LOCALE: Locale = 'en';

const STORAGE_KEY = 'docollab.locale';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/**
 * Maps a BCP-47 tag such as `fr-CA` or `ja-JP` to a supported locale. Unknown
 * tags return `null` so the caller can keep looking down the preference list.
 */
export function normalizeLocale(value: string | null | undefined): Locale | null {
  if (!value) return null;
  const lower = value.trim().toLowerCase();
  for (const locale of LOCALES) {
    if (lower === locale || lower.startsWith(`${locale}-`)) return locale;
  }
  return null;
}

export function readStoredLocale(): Locale | null {
  try {
    return normalizeLocale(localStorage.getItem(STORAGE_KEY));
  } catch {
    /* storage can be unavailable in hardened browsers */
    return null;
  }
}

export function storeLocale(locale: Locale): void {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* noop */
  }
}

/** Stored choice first, then the browser's language preferences, then English. */
export function detectLocale(): Locale {
  const stored = readStoredLocale();
  if (stored) return stored;

  if (typeof navigator !== 'undefined') {
    const candidates = navigator.languages?.length
      ? navigator.languages
      : navigator.language
        ? [navigator.language]
        : [];
    for (const candidate of candidates) {
      const match = normalizeLocale(candidate);
      if (match) return match;
    }
  }

  return DEFAULT_LOCALE;
}
