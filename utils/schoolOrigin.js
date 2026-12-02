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
