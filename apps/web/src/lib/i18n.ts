import lt from "../i18n/lt.json";
import en from "../i18n/en.json";

export const LOCALES = ["lt", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "lt";
export type MessageKey = keyof typeof lt;

const MESSAGES: Record<Locale, Record<string, string>> = { lt, en };
const BCP47: Record<Locale, string> = { lt: "lt-LT", en: "en-GB" };

export function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && (LOCALES as readonly string[]).includes(value);
}

type Params = Record<string, string | number>;

/**
 * Formats a message. Supports `{name}` placeholders and one ICU-style plural:
 * `{count, plural, one {# žingsnis} few {# žingsniai} other {# žingsnių}}`.
 * Lithuanian has the categories one / few / many / other; `many` (fractions) falls back to `other`.
 */
export function format(template: string, params: Params, locale: Locale): string {
  const rules = new Intl.PluralRules(BCP47[locale]);
  const withPlurals = template.replace(
    /\{(\w+), plural, ((?:\w+ \{[^{}]*\}\s*)+)\}/g,
    (_match, name: string, body: string) => {
      const n = Number(params[name]);
      const forms = new Map<string, string>();
      for (const m of body.matchAll(/(\w+) \{([^{}]*)\}/g)) forms.set(m[1] as string, m[2] as string);
      const chosen = forms.get(rules.select(n)) ?? forms.get("other") ?? "";
      return chosen.replaceAll("#", formatNumber(n, locale));
    },
  );
  return withPlurals.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/** Translate a key. Falls back to Lithuanian, then to the key itself, so a missing string is visible, not blank. */
export function t(locale: Locale, key: MessageKey, params: Params = {}): string {
  const template = MESSAGES[locale][key] ?? MESSAGES[DEFAULT_LOCALE][key] ?? key;
  return format(template, params, locale);
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(BCP47[locale]).format(value);
}

/** Lithuanian long form: "2026 m. gruodžio 2 d."; English: "2 December 2026". */
export function formatDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(BCP47[locale], { dateStyle: "long", timeZone: "Europe/Vilnius" }).format(
    date,
  );
}

/** ISO date (YYYY-MM-DD) in Vilnius time, for `datetime` attributes and compact display. */
export function isoDate(date: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vilnius" }).format(date);
}

/** Lithuanian is served at the root, English under /en/. `path` is locale-neutral, e.g. "/" or "/stojantiesiems/". */
export function localizePath(path: string, locale: Locale): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return locale === DEFAULT_LOCALE ? clean : `/en${clean}`;
}

/** Splits a URL pathname into its locale and locale-neutral path. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    return { locale: "en", path: pathname.slice(3) || "/" };
  }
  return { locale: DEFAULT_LOCALE, path: pathname };
}

export function htmlLang(locale: Locale): string {
  return locale;
}
