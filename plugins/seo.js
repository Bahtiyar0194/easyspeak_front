import { isSchoolHost, mainOrigin, NOINDEX_PATHS } from "~/utils/siteHost";
import { ALL_LOCALES, DEFAULT_LOCALE, isPublicPath, localizedPath } from "~/utils/localeRoutes";

/**
 * Общие метатеги всех страниц (и при SSR):
 * - <html lang> — язык интерфейса;
 * - canonical и og:url — всегда на главный домен, без параметров запроса
 *   (поддомены школ повторяют главный сайт);
 * - hreflang — у публичных страниц ссылки на все языковые версии
 *   (/courses, /kk/courses…), x-default — русская;
 * - noindex — кабинет, вход, приглашения и все поддомены школ;
 * - Open Graph / Twitter по умолчанию (страницы дополняют через usePageSeo).
 */
export default defineNuxtPlugin((nuxtApp) => {
  const route = useRoute();
  const requestUrl = useRequestURL();
  const nuxtError = useError();
  const { $i18n } = nuxtApp;

  const origin = mainOrigin(requestUrl);
  const schoolHost = isSchoolHost(requestUrl.hostname);

  useHead(() => {
    const locale = $i18n.locale.value;
    const iso = ($i18n.localeProperties.value?.iso || locale).replace("-", "_");
    const path = route.path === "/" ? "/" : route.path.replace(/\/$/, "");
    const canonical = origin + path;
    // Страница ошибки (404 и др.) — не в поиск и без canonical
    const noindex = schoolHost || !!nuxtError.value || NOINDEX_PATHS.test(route.path);
    const alternates =
      !noindex && isPublicPath(path)
        ? [
            ...ALL_LOCALES.map((code) => ({
              rel: "alternate",
              hreflang: code,
              href: origin + localizedPath(path, code),
              key: "hreflang-" + code,
            })),
            {
              rel: "alternate",
              hreflang: "x-default",
              href: origin + localizedPath(path, DEFAULT_LOCALE),
              key: "hreflang-x-default",
            },
          ]
        : [];

    return {
      htmlAttrs: { lang: locale },
      // «Курсы · EasySpeak»; название, где EasySpeak уже есть, не дублируем
      titleTemplate: (title) => (!title ? "EasySpeak" : /easyspeak/i.test(title) ? title : `${title} · EasySpeak`),
      link: noindex ? [] : [{ rel: "canonical", href: canonical, key: "canonical" }, ...alternates],
      meta: [
        ...(noindex ? [{ name: "robots", content: "noindex, nofollow", key: "robots" }] : []),
        { property: "og:site_name", content: "EasySpeak", key: "og:site_name" },
        { property: "og:type", content: "website", key: "og:type" },
        { property: "og:locale", content: iso, key: "og:locale" },
        { property: "og:url", content: canonical, key: "og:url" },
        { property: "og:image", content: `${origin}/icon-512.png`, key: "og:image" },
        { name: "twitter:card", content: "summary", key: "twitter:card" },
      ],
    };
  });
});
