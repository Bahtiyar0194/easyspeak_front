import {
  DEFAULT_LOCALE,
  splitLocalePath,
  isPublicPath,
  localizedPath,
  isBotUserAgent,
} from "~/utils/localeRoutes";

/**
 * Язык публичных страниц задаёт адрес:
 * - /kk/courses — казахский (и запоминается в cookie, как при выборе вручную);
 * - /courses — русский. Посетителя с другим выбранным или определённым по
 *   браузеру языком переводим на его адрес (/kk/courses), бота — нет:
 *   поисковик должен видеть русскую версию по адресу без префикса.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const i18n = nuxtApp.$i18n;
  const ua = import.meta.server ? useRequestHeaders(["user-agent"])["user-agent"] : navigator.userAgent;
  const bot = isBotUserAgent(ua);

  addRouteMiddleware(
    "locale-route",
    async (to) => {
      // Префикс языка учитываем и у несуществующих адресов (/kk/…) — 404 на этом языке
      const { lang } = splitLocalePath(to.path);
      const current = i18n.locale.value;

      if (lang) {
        if (current !== lang) await i18n.setLocale(lang);
        return;
      }

      if (!isPublicPath(to.path) || current === DEFAULT_LOCALE) return;
      if (bot) {
        await i18n.setLocale(DEFAULT_LOCALE);
        return;
      }
      return navigateTo({ path: localizedPath(to.path, current), query: to.query, hash: to.hash }, { redirectCode: 302 });
    },
    { global: true },
  );
});
