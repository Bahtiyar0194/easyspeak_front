// Хост сайта: главный домен (easyspeak.kz, localhost) или поддомен школы
// (school.easyspeak.kz, school.localhost). Та же логика, что в isSubdomain.js
// и на сервере (CheckSubdomain), но по имени хоста — работает и при SSR.
export const isSchoolHost = (hostname) => {
  const host = String(hostname || "").replace(/^www\./, "").split(":")[0];
  const parts = host.split(".");
  return !((parts.length === 1 && parts[0] === "localhost") || (parts.length === 2 && parts[1] !== "localhost"));
};

// Адрес главного домена: у поддомена школы убираем первую часть
export const mainOrigin = (url) => {
  const host = url.host.replace(/^www\./, "");
  const main = isSchoolHost(url.hostname) ? host.split(".").slice(1).join(".") : host;
  return `${url.protocol}//${main}`;
};

// Разделы, которые не нужны в поиске: кабинет, вход, приглашения, ошибки
export const NOINDEX_PATHS = /^\/(dashboard|auth|invite|error|payment-result)(\/|$)/;
