import { ref, reactive } from "vue";
import { useNotify } from "~/composables/useNotify";

// Автоперевод для словаря и фраз (openai/translate): транскрипция и переводы
// на языки перевода курса (по умолчанию казахский и русский).
//
//   const auto = useAutoTranslate({ transcription: true });
//   auto.markManual("kk")                   — поле поправили вручную
//   auto.translate(text, (result) => {...}) — заполнит только НЕ ручные поля
//   auto.translate(text, apply, { force: true }) — «Перевести заново»: все поля
//   auto.translate(text, apply, { courseId })  — перевод с изучаемого языка курса
//                                                на его языки перевода (kk, ru, uz…)
//   auto.reset()                            — форма закрыта / очищена
//
// Защита от гонок: если текст поменяли, пока шёл запрос, старый ответ
// отбрасывается. Ошибка перевода — уведомление, а не переход на /error:
// введённое в форму не теряется.
// Ключи ответа: transcription и теги языков (kk, ru, en, uz, ky)
const LANG_KEY = /^[a-z]{2}$/;

export const useAutoTranslate = ({ transcription = false } = {}) => {
  const { $axiosPlugin } = useNuxtApp();
  const { t } = useI18n();
  const notify = useNotify();

  const translating = ref(false);
  const manual = reactive(new Set());
  let requestId = 0;

  const markManual = (key) => manual.add(key);

  const reset = () => {
    requestId++;
    manual.clear();
    translating.value = false;
  };

  const translate = async (text, apply, { force = false, courseId = null } = {}) => {
    const value = String(text || "").trim();
    if (!value) return;

    const id = ++requestId;
    translating.value = true;

    try {
      const params = { text: value };
      if (transcription) params.transcription = true;
      // Язык слова — изучаемый язык курса (без курса — английский)
      if (courseId) params.course_id = courseId;

      const { data } = await $axiosPlugin.get("openai/translate", { params });
      if (id !== requestId) return;

      if (force) manual.clear();

      const result = {};
      for (const [key, value] of Object.entries(data || {})) {
        if ((key === "transcription" || LANG_KEY.test(key)) && value != null && !manual.has(key)) result[key] = value;
      }
      apply(result);
    } catch (err) {
      if (id !== requestId) return;
      notify(
        "warning",
        err?.response?.status === 422 && err.response.data?.message
          ? err.response.data.message
          : t("auto_translate.failed"),
      );
    } finally {
      if (id === requestId) translating.value = false;
    }
  };

  return { translating, manual, markManual, translate, reset };
};
