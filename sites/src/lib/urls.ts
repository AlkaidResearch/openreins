/**
 * Locale- and BASE_PATH-aware URL helpers.
 *
 * Works in Astro frontmatter and in client islands: Vite inlines
 * `import.meta.env.BASE_URL` at build time for both targets.
 *
 * English lives at the site root, Chinese mirrors live under `/zh/`.
 * Every path passed to these helpers is written *without* a leading slash
 * and *without* the locale prefix (e.g. `''`, `'leaderboard/'`, `'brand/mark-96.webp'`).
 */

export type Lang = 'en' | 'zh';

export const LOCALES: readonly Lang[] = ['en', 'zh'] as const;

function normalizeBase(value: string): string {
  if (!value) return '/';
  return value.endsWith('/') ? value : value + '/';
}

const rawBase = (import.meta.env.BASE_URL as string | undefined) ?? '/';

/** BASE_URL always ends with a single slash: `/` or `/openreins/`. */
export const BASE: string = normalizeBase(rawBase);

/** Prefix a public asset path with BASE_URL (no locale prefix). */
export function asset(path = ''): string {
  const clean = String(path ?? '').replace(/^\/+/, '');
  return clean ? BASE + clean : BASE;
}

/** Alias of `asset` for paths/link targets. */
export const withBase = asset;

/** Build a localized route href, including BASE_URL. `lang='en'` is at root. */
export function localizedPath(lang: Lang, path = ''): string {
  const clean = String(path ?? '').replace(/^\/+/, '');
  const prefix = lang === 'zh' ? 'zh/' : '';
  const joined = prefix + clean;
  return joined ? BASE + joined : BASE;
}

/** Alias used by pages/components: `href('zh', 'leaderboard/')`. */
export const href = localizedPath;
export const localeHref = localizedPath;

/** Remove BASE_URL from a pathname, returning the site-relative remainder. */
export function stripBase(pathname: string): string {
  let p = String(pathname ?? '');
  if (p.startsWith(BASE)) return p.slice(BASE.length);
  // Tolerate a pathname already stripped of the base.
  if (BASE !== '/') {
    const trimmed = BASE.slice(0, -1);
    if (p === trimmed) return '';
    if (p.startsWith(trimmed + '/')) return p.slice(trimmed.length + 1);
  }
  return p.replace(/^\/+/, '');
}

/** Detect the locale from a full pathname (with or without BASE_URL). */
export function localeFromPath(pathname: string): Lang {
  const rest = stripBase(pathname);
  return /^zh(\/|$)/.test(rest) ? 'zh' : 'en';
}

/**
 * Route path without BASE_URL and without the locale prefix, preserving the
 * trailing slash: `/zh/leaderboard/` -> `leaderboard/`.
 */
export function routePath(pathname: string): string {
  let rest = stripBase(pathname);
  rest = rest.replace(/^zh(?:\/|$)/, '');
  rest = rest.replace(/^\/+/, '');
  return rest;
}

/** Link straight to the matching route in the other locale (no JS required). */
export function switchLocalePath(target: Lang, pathname: string): string {
  return localizedPath(target, routePath(pathname));
}

export const switchLocaleHref = switchLocalePath;

/** Canonical route path (with base + locale) for the current page. */
export function currentLocalized(pathname: string): string {
  const lang = localeFromPath(pathname);
  return localizedPath(lang, routePath(pathname));
}

/** Primary navigation entries (English route keys, mirrored under /zh/). */
export const NAV_KEYS = ['leaderboard', 'cases', 'method', 'paper'] as const;
export type NavKey = (typeof NAV_KEYS)[number];

export const NAV_PATHS: Record<NavKey, string> = {
  leaderboard: 'leaderboard/',
  cases: 'cases/',
  method: 'method/',
  paper: 'paper/',
};

/** Derive the active top-level section from a pathname. */
export function sectionFromPath(pathname: string): NavKey | 'home' {
  const rest = routePath(pathname);
  if (rest.startsWith('leaderboard')) return 'leaderboard';
  if (rest.startsWith('cases')) return 'cases';
  if (rest.startsWith('method')) return 'method';
  if (rest.startsWith('paper')) return 'paper';
  return 'home';
}
