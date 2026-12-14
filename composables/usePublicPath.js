import { localizedPath } from "~/utils/localeRoutes";

// Ссылка на публичную страницу на текущем языке: "/courses" → "/kk/courses"
export const usePublicPath = () => {
  const { locale } = useI18n();
  return (path) => localizedPath(path, locale.value);
};
