// robots.txt: на главном домене закрыт кабинет и вход, на поддоменах школ —
// всё (их страницы повторяют главный сайт)
export default defineEventHandler((event) => {
  const url = getRequestURL(event, { xForwardedHost: true, xForwardedProto: true });
  setHeader(event, "Content-Type", "text/plain; charset=utf-8");

  if (isSchoolHost(url.hostname)) {
    return "User-agent: *\nDisallow: /\n";
  }

  return [
    "User-agent: *",
    "Disallow: /dashboard",
    "Disallow: /auth",
    "Disallow: /invite",
    "Disallow: /error",
    "Disallow: /payment-result",
    "",
    `Sitemap: ${mainOrigin(url)}/sitemap.xml`,
    "",
  ].join("\n");
});
