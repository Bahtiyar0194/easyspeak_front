import { isSubdomain } from "./isSubdomain";

// Адрес, по которому открывается кабинет школы.
// На поддомене (school.easyspeak.kz) — поддомен нужной школы,
// на главном домене — тот же адрес: школу помнит localStorage.subdomain
export const schoolOrigin = (domain) => {
  const { protocol, host } = window.location;

  if (!isSubdomain()) {
    return `${protocol}//${host}`;
  }

  const baseHost = host.split(".").slice(1).join(".");
  return `${protocol}//${domain}.${baseHost}`;
};

// Всегда поддомен школы — и с главного домена (ссылки для учеников:
// регистрация ученика возможна только на адресе его школы)
export const schoolSubdomainOrigin = (domain) => {
  const { protocol, host } = window.location;
  const baseHost = isSubdomain() ? host.split(".").slice(1).join(".") : host.replace(/^www\./, "");
  return `${protocol}//${domain}.${baseHost}`;
};

// Поддомен текущего адреса (school.easyspeak.kz → school), иначе null
export const currentSubdomain = () =>
  isSubdomain() ? window.location.hostname.split(".")[0] : null;
