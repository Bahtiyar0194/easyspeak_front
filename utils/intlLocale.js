// Код языка сайта → локаль для Intl / toLocaleString (даты, дни недели)
const INTL = { kk: "kk-KZ", ru: "ru-RU", en: "en-US", uz: "uz-Latn-UZ", ky: "ky-KG" };

export const intlLocale = (code) => INTL[String(code || "ru").split("-")[0]] || "ru-RU";

// Код языка сайта → локаль dayjs (узбекский — латиница)
export const dayjsLocale = (code) => {
  const c = String(code || "ru").split("-")[0];
  return c === "uz" ? "uz-latn" : c;
};
