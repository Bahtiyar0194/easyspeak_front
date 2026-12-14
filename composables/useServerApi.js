/**
 * GET к API, который работает и при SSR (axios-плагин — только в браузере):
 * публичные страницы грузят данные на сервере, чтобы поисковик видел их в HTML.
 * Язык и токен — из тех же cookie, что у axios-плагина
 */
export const useServerApi = () => {
  const config = useRuntimeConfig();
  const lang = useCookie("lang");
  const token = useCookie("sanctum.token.cookie");
  const { locale } = useI18n();

  return (path, options = {}) =>
    $fetch(path, {
      baseURL: config.public.apiBase,
      ...options,
      headers: {
        Accept: "application/json",
        // Язык страницы (на публичных — из адреса), cookie — запасной
        "Accept-Language": locale.value || lang.value,
        ...(token.value ? { Authorization: "Bearer " + token.value } : {}),
        ...(options.headers || {}),
      },
    });
};
