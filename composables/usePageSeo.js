/**
 * Метатеги публичной страницы: title, description, Open Graph, Twitter и
 * (по желанию) разметка schema.org. Значения — строки или функции/refs:
 * пересчитываются, когда данные страницы загрузились.
 *
 * usePageSeo({ title: () => course.value?.course_name, description: ..., jsonLd: () => ({...}) })
 */
export const usePageSeo = ({ title, description, jsonLd } = {}) => {
  const val = (v) => String(toValue(v) ?? "");
  // Описание для поиска: без разметки, одной строкой, до 160 символов
  const clean = (text) => {
    const plain = text.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
    return plain.length > 160 ? plain.slice(0, 157).replace(/\s+\S*$/, "") + "…" : plain;
  };

  useSeoMeta({
    title: () => val(title),
    description: () => clean(val(description)),
    ogTitle: () => val(title),
    ogDescription: () => clean(val(description)),
    twitterTitle: () => val(title),
    twitterDescription: () => clean(val(description)),
  });

  if (jsonLd) {
    useHead(() => {
      const data = toValue(jsonLd);
      return data
        ? // «<» экранируем: текст курса не должен закрыть тег <script>
          { script: [{ type: "application/ld+json", key: "ld-json", innerHTML: JSON.stringify(data).replace(/</g, "\\u003c") }] }
        : {};
    });
  }
};
