// Нет перевода на выбранном языке — показываем русский, а не ключ
export default defineI18nConfig(() => ({
  fallbackLocale: "ru",
  fallbackWarn: false,
}));
