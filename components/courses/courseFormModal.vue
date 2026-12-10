<template>
  <!-- Создание (courseSlug не задан) и правка курса -->
  <modal
    :show="props.show"
    :onClose="close"
    :className="'modal-lg'"
    :showLoader="loading || saving"
    :closeOnClickSelf="false"
  >
    <template v-slot:header_content>
      <h4>
        {{
          isEdit ? $t("pages.courses.manage.edit_title") : $t("pages.courses.manage.create_title")
        }}
      </h4>
    </template>
    <template v-slot:body_content>
      <form class="mt-2 flex flex-col gap-4" ref="formRef" @submit.prevent="submit">
        <!-- Языки перевода курса: на них переводятся слова, фразы, задания и названия -->
        <fieldset class="course-langs">
          <legend class="text-sm font-medium mb-2">{{ $t("pages.courses.manage.translation_langs") }}</legend>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="lang in translationLanguages"
              :key="lang.code"
              type="button"
              class="course-lang-chip"
              :aria-pressed="form.translation_langs.includes(lang.code)"
              @click="toggleLang(lang.code)"
            >
              <i
                class="pi"
                :class="form.translation_langs.includes(lang.code) ? 'pi-check' : 'pi-plus'"
                aria-hidden="true"
              ></i>
              {{ $t("content_lang." + lang.code) }}
            </button>
          </div>
          <p class="mb-0 mt-2 text-xs" :class="errors.translation_langs ? 'text-danger' : 'text-inactive'">
            {{ errors.translation_langs ? errors.translation_langs[0] : $t("pages.courses.manage.translation_langs_hint") }}
          </p>

          <!-- Языки, на которые часть содержимого ещё не переведена: перевод ИИ в фоне -->
          <ul v-if="untranslatedRows.length" class="course-untranslated">
            <li v-for="row in untranslatedRows" :key="row.code">
              <span class="min-w-0">
                <template v-if="row.state === 'done'">
                  <i class="pi pi-check-circle text-success" aria-hidden="true"></i>
                  {{ $t("pages.courses.manage.translated", { lang: $t("content_lang." + row.code) }) }}
                </template>
                <template v-else-if="row.state === 'running'">
                  <i class="pi pi-spin pi-spinner text-corp" aria-hidden="true"></i>
                  {{
                    row.total
                      ? $t("pages.courses.manage.translating", { done: row.done, total: row.total })
                      : $t("pages.courses.manage.translate_queued")
                  }}
                </template>
                <template v-else>
                  <i class="pi pi-language text-amber-500" aria-hidden="true"></i>
                  <span :title="$t('pages.courses.manage.untranslated_hint')">
                    {{ $t("pages.courses.manage.untranslated", { lang: $t("content_lang." + row.code), n: row.count }) }}
                  </span>
                  <span v-if="row.state === 'failed'" class="block text-xs text-danger">
                    {{ $t("pages.courses.manage.translate_failed") }}
                  </span>
                </template>
              </span>
              <button
                v-if="row.state !== 'done' && row.state !== 'running'"
                type="button"
                class="btn btn-sm btn-light shrink-0"
                @click="translateWithAi(row.code)"
              >
                <i class="bi bi-stars" aria-hidden="true"></i>
                {{ $t("pages.courses.manage.translate_ai") }}
              </button>
            </li>
          </ul>
        </fieldset>

        <!-- data-tour — цели пошаговой инструкции «Как создать курс» (страница «Помощь») -->
        <div class="flex flex-col gap-4" data-tour="course-form-name">
          <div v-for="code in form.translation_langs" :key="'name_' + code" class="form-group-border active">
            <i class="pi pi-book"></i>
            <input v-model="form.names[code]" autocomplete="off" type="text" placeholder=" " maxlength="100" />
            <label :class="{ 'label-error': errors['course_name_' + code] }">
              {{
                errors["course_name_" + code]
                  ? errors["course_name_" + code][0]
                  : $t("pages.courses.manage.name_in", { lang: $t("content_lang." + code) })
              }}
            </label>
          </div>
        </div>

        <div class="form-group-border select active label-active" data-tour="course-form-lang">
          <i class="pi pi-globe"></i>
          <!-- Без значения по умолчанию: язык нужно выбрать явно -->
          <select v-model="form.target_lang" required>
            <option disabled value="">{{ $t("pages.courses.manage.choose_target_lang") }}</option>
            <option v-for="lang in languages" :key="lang.code" :value="lang.code">
              {{ lang.name }}
            </option>
          </select>
          <label :class="{ 'label-error': errors.target_lang }">
            {{ errors.target_lang ? errors.target_lang[0] : $t("pages.courses.manage.target_lang") }}
          </label>
        </div>

        <div v-for="code in form.translation_langs" :key="'desc_' + code" class="form-group-border active">
          <i class="pi pi-align-left"></i>
          <textarea v-model="form.descriptions[code]" placeholder=" " rows="3" maxlength="1000"></textarea>
          <label :class="{ 'label-error': errors['course_description_' + code] }">
            {{
              errors["course_description_" + code]
                ? errors["course_description_" + code][0]
                : $t("pages.courses.manage.description_in", { lang: $t("content_lang." + code) })
            }}
          </label>
        </div>

        <!-- Текущая обложка: заменить или убрать -->
        <div v-if="currentPoster && !removePoster && !replacingPoster" class="course-poster-current">
          <img :src="currentPosterUrl" alt="" />
          <div class="flex flex-col gap-2 min-w-0">
            <p class="mb-0 font-medium">{{ $t("pages.courses.manage.poster") }}</p>
            <div class="flex flex-wrap gap-2">
              <button type="button" class="btn btn-sm btn-light" @click="replacingPoster = true">
                <i class="pi pi-replay" aria-hidden="true"></i>
                {{ $t("file.replace.replace") }}
              </button>
              <button type="button" class="btn btn-sm btn-light" @click="removePoster = true">
                <i class="pi pi-trash" aria-hidden="true"></i>
                {{ $t("delete") }}
              </button>
            </div>
          </div>
        </div>

        <template v-else>
          <div data-tour="course-form-poster">
            <fileUploadButton
              :id="'course_poster_' + (props.courseSlug || 'new')"
              :name="'poster'"
              :accept="'image/jpeg,image/png,image/webp'"
              :error="errors.poster"
              :icon="'pi pi-image'"
              :label="$t('pages.courses.manage.poster_hint')"
            />
          </div>
          <button
            v-if="currentPoster"
            type="button"
            class="btn btn-sm btn-light self-start"
            @click="cancelPosterChange"
          >
            <i class="pi pi-undo" aria-hidden="true"></i>
            {{ $t("pages.courses.manage.keep_poster") }}
          </button>
        </template>

        <!-- Черновик видят только сотрудники школы; ученики — опубликованный курс -->
        <div v-if="isEdit" class="flex flex-col gap-1">
          <label class="custom-radio-checkbox">
            <input v-model="form.is_published" type="checkbox" />
            <span>{{ $t("pages.courses.manage.published") }}</span>
          </label>
          <p class="mb-0 text-xs text-inactive">{{ $t("pages.courses.manage.published_hint") }}</p>
        </div>
        <p v-else class="mb-0 text-xs text-inactive">
          <i class="pi pi-info-circle" aria-hidden="true"></i>
          {{ $t("pages.courses.manage.created_as_draft") }}
        </p>

        <div class="flex flex-wrap items-center gap-2">
          <button
            class="btn btn-primary"
            :class="{ loading: saving }"
            :disabled="saving || loading || deleting"
            type="submit"
            data-tour="course-form-submit"
          >
            <i :class="isEdit ? 'pi pi-check' : 'pi pi-plus'" aria-hidden="true"></i>
            {{ isEdit ? $t("save") : $t("create") }}
          </button>

          <!-- Удалить курс можно, пока по нему никто не учится (проверяет сервер) -->
          <button
            v-if="isEdit && props.onDeleted"
            type="button"
            class="btn btn-outline-danger ml-auto"
            :class="{ loading: deleting }"
            :disabled="saving || loading || deleting"
            @click="deleteCourse"
          >
            <i class="pi pi-trash" aria-hidden="true"></i>
            {{ $t("pages.courses.manage.delete_course") }}
          </button>
        </div>
      </form>
    </template>
  </modal>
</template>

<script setup>
import modal from "../ui/modal.vue";
import fileUploadButton from "../ui/fileUploadButton.vue";
import { useRouter } from "nuxt/app";
import { useNotify } from "~/composables/useNotify";
import { useConfirm } from "~/composables/useConfirm";
import { clearCourseLangs } from "~/composables/useCourseLangs";

const props = defineProps({
  show: { type: Boolean, required: true },
  // slug курса для правки; пусто — создание
  courseSlug: { type: String, required: false, default: "" },
  onClose: { type: Function, required: true },
  onSaved: { type: Function, required: false },
  // Задан — в режиме правки есть кнопка «Удалить курс»
  onDeleted: { type: Function, required: false },
});

const { t } = useI18n();
const notify = useNotify();
const router = useRouter();
const config = useRuntimeConfig();
const { $axiosPlugin } = useNuxtApp();

const isEdit = computed(() => !!props.courseSlug);

// names / descriptions — по тегам языков перевода: { kk: "...", ru: "...", uz: "..." }
const emptyForm = (langs = ["kk", "ru"]) => ({
  translation_langs: [...langs],
  names: {},
  descriptions: {},
  target_lang: "",
  is_published: false,
});

const form = ref(emptyForm());
const errors = ref({});
const languages = ref([]);
// Все языки перевода сайта: [{ code, name }]
const translationLanguages = ref([]);

const toggleLang = (code) => {
  const list = form.value.translation_langs;
  if (list.includes(code)) {
    // Хотя бы один язык должен остаться
    if (list.length > 1) form.value.translation_langs = list.filter((c) => c !== code);
    else errors.value = { ...errors.value, translation_langs: [t("pages.courses.manage.need_one_lang")] };
  } else {
    // Порядок — как в общем списке языков
    const order = translationLanguages.value.map((l) => l.code);
    form.value.translation_langs = [...list, code].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    delete errors.value.translation_langs;
  }
};

// ===== Перевод с ИИ на язык, добавленный позже =====
// untranslated: [{ code, count }] с сервера; jobs: code → { state, done, total }
const untranslated = ref([]);
const jobs = ref({});
let pollTimer = null;

const untranslatedRows = computed(() => {
  const rows = untranslated.value.map((u) => ({ ...u, ...(jobs.value[u.code] || { state: "idle" }) }));
  // Перевод закончился, а строки в списке уже нет — показать «всё переведено»
  Object.entries(jobs.value).forEach(([code, job]) => {
    if (!rows.some((r) => r.code === code)) rows.push({ code, count: 0, ...job });
  });
  return rows;
});

const pollTranslations = async () => {
  const running = Object.entries(jobs.value).filter(([, j]) => j.state === "running");
  if (!running.length || !props.show) {
    clearInterval(pollTimer);
    pollTimer = null;
    return;
  }
  for (const [code] of running) {
    try {
      const { data } = await $axiosPlugin.get(`courses/manage/${props.courseSlug}/translate_status`, { params: { lang: code } });
      if (data.status === "done") {
        jobs.value[code] = { state: "done" };
        untranslated.value = untranslated.value.filter((u) => u.code !== code);
        clearCourseLangs();
      } else if (data.status === "failed") {
        jobs.value[code] = { state: "failed" };
      } else {
        jobs.value[code] = { state: "running", done: data.done || 0, total: data.total || 0 };
      }
    } catch {
      jobs.value[code] = { state: "failed" };
    }
  }
};

const translateWithAi = async (code) => {
  jobs.value[code] = { state: "running", done: 0, total: 0 };
  try {
    await $axiosPlugin.post(`courses/manage/${props.courseSlug}/translate`, { lang: code });
  } catch {
    jobs.value[code] = { state: "failed" };
    return;
  }
  if (!pollTimer) pollTimer = setInterval(pollTranslations, 2000);
};

onBeforeUnmount(() => clearInterval(pollTimer));
const loading = ref(false);
const saving = ref(false);
const formRef = ref(null);

const currentPoster = ref(null);
const removePoster = ref(false);
const replacingPoster = ref(false);
const currentPosterUrl = computed(() =>
  currentPoster.value ? `${config.public.apiBase}/media/get/${currentPoster.value}` : "",
);

const cancelPosterChange = () => {
  removePoster.value = false;
  replacingPoster.value = false;
  delete errors.value.poster;
};

const toErrorPage = (err) => {
  if (err.response) {
    router.push({
      path: "/error",
      query: {
        status: err.response.status,
        message: err.response.data.message,
        url: err.request.responseURL,
      },
    });
  } else {
    router.push("/error");
  }
};

const load = async () => {
  loading.value = true;
  errors.value = {};
  form.value = emptyForm();
  untranslated.value = [];
  jobs.value = {};
  currentPoster.value = null;
  removePoster.value = false;
  replacingPoster.value = false;

  try {
    const requests = [$axiosPlugin.get("courses/manage/form_attributes")];
    if (isEdit.value) requests.push($axiosPlugin.get("courses/manage/" + props.courseSlug));
    const [attrs, course] = await Promise.all(requests);

    languages.value = attrs.data.languages;
    translationLanguages.value = attrs.data.translation_languages || [];
    form.value = emptyForm(attrs.data.default_translation_languages || ["kk", "ru"]);
    if (course) {
      const c = course.data;
      const names = {};
      const descriptions = {};
      // Переводы на все языки, где они есть (и на языки, убранные из курса, — вернутся с языком)
      translationLanguages.value.forEach(({ code }) => {
        if (c["course_name_" + code] != null) names[code] = c["course_name_" + code];
        if (c["course_description_" + code] != null) descriptions[code] = c["course_description_" + code];
      });
      form.value = {
        translation_langs: c.translation_langs?.length ? c.translation_langs : ["kk", "ru"],
        names,
        descriptions,
        target_lang: c.target_lang || "en",
        is_published: c.is_published === true,
      };
      untranslated.value = c.untranslated || [];
      currentPoster.value = c.course_poster_file;
    }
    loading.value = false;
  } catch (err) {
    props.onClose();
    toErrorPage(err);
  }
};

watch(
  () => props.show,
  (visible) => {
    if (visible) load();
  },
  { immediate: true },
);

const submit = async () => {
  if (saving.value) return;
  saving.value = true;
  errors.value = {};

  const formData = new FormData();
  formData.append("target_lang", form.value.target_lang ?? "");
  if (isEdit.value) formData.append("is_published", form.value.is_published ? 1 : 0);
  form.value.translation_langs.forEach((code) => {
    formData.append("translation_langs[]", code);
    formData.append("course_name_" + code, form.value.names[code] ?? "");
    formData.append("course_description_" + code, form.value.descriptions[code] ?? "");
  });
  const file = formRef.value?.querySelector('input[name="poster"]')?.files?.[0];
  if (file) formData.append("poster", file);
  else if (removePoster.value) formData.append("remove_poster", 1);

  const url = isEdit.value
    ? "courses/manage/" + props.courseSlug + "/update"
    : "courses/manage/create";

  await $axiosPlugin
    .post(url, formData)
    .then((response) => {
      saving.value = false;
      clearCourseLangs();
      notify("success", isEdit.value ? t("pages.courses.manage.saved") : t("pages.courses.manage.created"));
      props.onSaved?.(response.data);
      // Добавили язык, а содержимое на него ещё не переведено — остаёмся в форме:
      // здесь кнопка «Перевести с ИИ»
      if (isEdit.value && response.data?.untranslated?.length) {
        untranslated.value = response.data.untranslated;
        return;
      }
      close();
    })
    .catch((err) => {
      saving.value = false;
      if (err.response?.status == 422) {
        errors.value = err.response.data;
      } else {
        close();
        toErrorPage(err);
      }
    });
};

const deleting = ref(false);
const confirm = useConfirm();

const deleteCourse = async () => {
  const ok = await confirm({
    title: t("pages.courses.manage.delete_course"),
    message: t("pages.courses.manage.delete_course_confirm", {
      name: form.value.names[form.value.translation_langs[0]] || Object.values(form.value.names)[0] || "",
    }),
    confirmText: t("delete"),
    danger: true,
  });
  if (!ok) return;

  deleting.value = true;
  await $axiosPlugin
    .post("courses/manage/" + props.courseSlug + "/delete")
    .then(() => {
      deleting.value = false;
      notify("success", t("pages.courses.manage.course_deleted"));
      props.onClose();
      props.onDeleted?.();
    })
    .catch((err) => {
      deleting.value = false;
      if (err.response?.status == 409) {
        notify("warning", t("pages.courses.manage.delete_blocked." + err.response.data.reason));
      } else {
        close();
        toErrorPage(err);
      }
    });
};

const close = () => {
  if (saving.value || deleting.value) return;
  formRef.value?.reset();
  props.onClose();
};
</script>

<style scoped>
.course-langs {
  @apply m-0 p-0 border-0 min-w-0;
}

/* Языки перевода — переключатели; выбранный подсвечен цветом школы */
.course-lang-chip {
  @apply inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border duration-200;
  @apply bg-white text-dark-500 dark:bg-slate-800 dark:text-slate-100;
  border-color: var(--surface-border);
}

.course-lang-chip i {
  font-size: 0.75rem;
}

.course-lang-chip:hover {
  border-color: rgb(var(--corp) / 0.4);
}

.course-lang-chip[aria-pressed="true"] {
  @apply font-medium;
  color: rgb(var(--corp));
  border-color: rgb(var(--corp) / 0.5);
  background-color: rgb(var(--corp) / 0.08);
}

.course-untranslated {
  @apply mt-3 flex flex-col gap-2;
}

.course-untranslated li {
  @apply flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm;
  background: var(--cell-tint);
}

.course-untranslated li > span > i {
  margin-right: 0.35rem;
}
</style>
