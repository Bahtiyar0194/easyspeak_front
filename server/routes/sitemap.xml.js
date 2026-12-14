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
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...pages.map(
      (p) =>
        `  <url><loc>${escapeXml(origin + p.path)}</loc><changefreq>${p.changefreq}</changefreq><priority>${p.priority}</priority></url>`,
    ),
    "</urlset>",
    "",
  ].join("\n");
});
