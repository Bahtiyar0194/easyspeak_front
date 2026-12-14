// Языки адресов: русский без префикса, остальные — /kk/…, /en/… (utils/localeRoutes.js)
const LOCALES = ["ru", "kk", "en", "uz", "ky"];
const localized = (path, lang) => (lang === "ru" ? path : `/${lang}${path === "/" ? "" : path}`);

// Публичные страницы без параметров
const STATIC_PAGES = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/courses", priority: "0.9", changefreq: "weekly" },
  { path: "/privacy-policy", priority: "0.2", changefreq: "yearly" },
  { path: "/refund-policy", priority: "0.2", changefreq: "yearly" },
  { path: "/the-offer-agreement", priority: "0.2", changefreq: "yearly" },
];

const escapeXml = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Курсы платформы, которые видит гость, — раз в час
const getCourses = defineCachedFunction(
  async (apiBase) => {
    try {
      const courses = await $fetch(`${apiBase}/courses/get`, {
        headers: { Accept: "application/json", "Accept-Language": "ru" },
        timeout: 10000,
      });
      return Array.isArray(courses) ? courses.map((c) => c.course_name_slug).filter(Boolean) : [];
    } catch (e) {
      console.warn("[sitemap] courses:", e?.message);
      return [];
    }
  },
  { maxAge: 60 * 60, name: "sitemap-courses", getKey: () => "all" },
);

// sitemap.xml — только на главном домене
export default defineEventHandler(async (event) => {
  const url = getRequestURL(event, { xForwardedHost: true, xForwardedProto: true });
  if (isSchoolHost(url.hostname)) {
    throw createError({ statusCode: 404 });
  }

  const origin = mainOrigin(url);
  const slugs = await getCourses(useRuntimeConfig(event).public.apiBase);
  const pages = [
    ...STATIC_PAGES,
    ...slugs.map((slug) => ({ path: `/courses/${encodeURIComponent(slug)}`, priority: "0.8", changefreq: "weekly" })),
  ];

  setHeader(event, "Content-Type", "application/xml; charset=utf-8");
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    // Каждая языковая версия — отдельный <url> со ссылками на все версии
    ...pages.flatMap((p) => {
      const links = [
        ...LOCALES.map(
          (l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${escapeXml(origin + localized(p.path, l))}"/>`,
        ),
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(origin + p.path)}"/>`,
      ].join("\n");
      return LOCALES.map(
        (l) =>
          `  <url>\n    <loc>${escapeXml(origin + localized(p.path, l))}</loc>\n${links}\n    <changefreq>${p.changefreq}</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`,
      );
    }),
    "</urlset>",
    "",
  ].join("\n");
});
