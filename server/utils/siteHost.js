// Серверная копия utils/siteHost.js (Nitro не подключает файлы из utils/ клиента):
// главный домен или поддомен школы — по имени хоста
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
