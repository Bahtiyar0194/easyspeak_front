// Языки в адресах публичных страниц (для поиска): /kk/courses, /en/courses…
// Русский — язык по умолчанию, без префикса. Кабинет и вход — без префиксов,
// язык там по-прежнему из cookie (стратегия i18n no_prefix).
export const DEFAULT_LOCALE = "ru";
export const PREFIX_LOCALES = ["kk", "en", "uz", "ky"];
export const ALL_LOCALES = [DEFAULT_LOCALE, ...PREFIX_LOCALES];

// Пути страниц (как их называет Nuxt), у которых есть копии с префиксом языка
export const PUBLIC_PAGE_PATHS = [
  "/",
  "/courses",
  "/courses/:course()",
  "/privacy-policy",
  "/refund-policy",
  "/the-offer-agreement",
];

// Те же страницы по реальному адресу (без префикса)
const PUBLIC_PATH_RE = /^\/(courses(\/[^/]+)?|privacy-policy|refund-policy|the-offer-agreement)?\/?$/;

const PREFIX_RE = new RegExp(`^/(${PREFIX_LOCALES.join("|")})(?=/|$)`);

// "/kk/courses" → { lang: "kk", base: "/courses" }; "/courses" → { lang: null, base: "/courses" }
export const splitLocalePath = (path) => {
  const m = String(path || "/").match(PREFIX_RE);
  if (!m) return { lang: null, base: path || "/" };
  return { lang: m[1], base: path.slice(m[0].length) || "/" };
};

export const isPublicPath = (path) => PUBLIC_PATH_RE.test(splitLocalePath(path).base);

// Адрес публичной страницы на языке lang; прочие адреса не меняются
export const localizedPath = (path, lang) => {
  const [pathname, rest = ""] = String(path).split(/(?=[?#])/, 2);
  const { base } = splitLocalePath(pathname);
  if (!PUBLIC_PATH_RE.test(base)) return path;
  if (!lang || lang === DEFAULT_LOCALE) return base + rest;
  return `/${lang}${base === "/" ? "" : base}` + rest;
};

// Поисковые и «превью» боты: им язык из Accept-Language не навязываем
export const isBotUserAgent = (ua) =>
  /bot|crawl|spider|slurp|yandex|google|bing|baidu|duckduck|facebookexternalhit|telegram|whatsapp|vkshare|lighthouse/i.test(
    String(ua || ""),
  );
