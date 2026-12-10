// Языки перевода курса (kk, ru, uz, …) — какие поля перевода показывать в формах
// слова, фразы, задания, категории словаря.
//
//   const langs = useCourseLangs(() => ({ courseId: form.course_id }));
//   const langs = useCourseLangs(() => ({ lessonId: route.params.lesson }));
//
// Ответы кешируются на время сессии страницы; после смены языков курса —
// clearCourseLangs(). Пока не загрузилось — казахский и русский, как раньше
import { ref, watch, toValue } from "vue";

const DEFAULT_LANGS = ["kk", "ru"];
const cache = new Map();

export const clearCourseLangs = () => cache.clear();

export const useCourseLangs = (source) => {
  const { $axiosPlugin } = useNuxtApp();
  const langs = ref([...DEFAULT_LANGS]);

  watch(
    () => toValue(source) || {},
    async ({ courseId, lessonId, sectionId }) => {
      const key = courseId ? `c${courseId}` : lessonId ? `l${lessonId}` : sectionId ? `s${sectionId}` : null;
      if (!key) {
        langs.value = [...DEFAULT_LANGS];
        return;
      }
      if (!cache.has(key)) {
        cache.set(
          key,
          $axiosPlugin
            .get("courses/manage/content_langs", {
              params: { course_id: courseId || undefined, lesson_id: lessonId || undefined, section_id: sectionId || undefined },
            })
            .then((res) => res.data.langs)
            .catch(() => {
              cache.delete(key);
              return null;
            }),
        );
      }
      const result = await cache.get(key);
      if (Array.isArray(result) && result.length) langs.value = result;
    },
    { immediate: true, deep: true },
  );

  return langs;
};
