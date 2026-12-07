import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { formatDateTime as formatDateTimeFor, formatRelativeTime as formatRelativeTimeFor } from '../lib/time';
import { LOCALE_META, detectLocale, storeLocale, type Locale } from './locales';
import { messages, type MessageKey, type PluralKey } from './messages';

type InterpolationValues = Record<string, string | number>;

export interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** Translates a key and replaces `{placeholders}` with `values`. */
  t: (key: MessageKey, values?: InterpolationValues) => string;
  /** Selects `base.one` / `base.other` with `Intl.PluralRules`. */
  tp: (base: PluralKey, count: number, values?: InterpolationValues) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatDate: (isoDate: string) => string;
  formatRelative: (isoDate: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function interpolate(template: string, values?: InterpolationValues): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = values[name];
    return value === undefined ? match : String(value);
  });
}

const pluralCache = new Map<Locale, Intl.PluralRules>();
function pluralRules(locale: Locale): Intl.PluralRules {
  let rules = pluralCache.get(locale);
  if (!rules) {
    rules = new Intl.PluralRules(locale);
    pluralCache.set(locale, rules);
  }
  return rules;
}

const numberCache = new Map<string, Intl.NumberFormat>();
function numberFormat(locale: Locale, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  const cacheKey = `${locale}:${JSON.stringify(options ?? {})}`;
  let formatter = numberCache.get(cacheKey);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, options);
    numberCache.set(cacheKey, formatter);
  }
  return formatter;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale);

  useEffect(() => {
    const meta = LOCALE_META[locale];
    document.documentElement.lang = meta.htmlLang;
    document.documentElement.dir = meta.dir;
    document.documentElement.dataset.locale = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    storeLocale(next);
  }, []);

  const t = useCallback(
    (key: MessageKey, values?: InterpolationValues) => interpolate(messages[locale][key], values),
    [locale],
  );

  const tp = useCallback(
    (base: PluralKey, count: number, values?: InterpolationValues) => {
      const dictionary = messages[locale];
      const category = pluralRules(locale).select(count);
      const key = `${base}.${category}` as MessageKey;
      const template =
        dictionary[key] ??
        dictionary[`${base}.other` as MessageKey] ??
        dictionary[`${base}.one` as MessageKey] ??
        base;
      return interpolate(template, { ...values, count });
    },
    [locale],
  );

  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions) =>
      numberFormat(locale, options).format(value),
    [locale],
  );

  const formatDate = useCallback((isoDate: string) => formatDateTimeFor(isoDate, locale), [locale]);
  const formatRelative = useCallback(
    (isoDate: string) => formatRelativeTimeFor(isoDate, locale),
    [locale],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ locale, setLocale, t, tp, formatNumber, formatDate, formatRelative }),
    [locale, setLocale, t, tp, formatNumber, formatDate, formatRelative],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}
