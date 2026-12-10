<template>
  <!-- Быстрое добавление слов / фраз прямо из окна выбора для задания.
       Список — по одному на строку; ИИ заполняет переводы (и транскрипцию
       у слов), озвучка создаётся при сохранении. Сохранённые и уже
       существующие записи сразу выбираются в задание (emit «added») -->
  <div class="card p-4 quick-add">
    <div class="flex items-center justify-between gap-2 mb-3">
      <h5 class="mb-0">{{ $t(`quick_add.title_${kind}`) }}</h5>
      <button type="button" class="btn btn-sm btn-light" @click="emit('close')">
        <i class="pi pi-times" aria-hidden="true"></i>
        {{ $t("quick_add.close") }}
      </button>
    </div>

    <div class="custom-grid">
      <div class="col-span-12 md:col-span-6">
        <div class="form-group-border select active label-active">
          <i class="pi pi-book"></i>
          <select v-model="courseId" :disabled="saving">
            <option disabled value="">{{ $t("pages.courses.choose_a_course") }}</option>
            <option
              v-for="course in courses"
              :key="course.course_id"
              :value="String(course.course_id)"
            >
              {{ course.course_name }}
            </option>
          </select>
          <label>{{ $t("pages.courses.course") }}</label>
        </div>
      </div>

      <div class="col-span-12 md:col-span-6">
        <div class="form-group-border select active label-active">
          <i class="pi pi-microphone"></i>
          <select v-model="voiceId" :disabled="saving || !voices.length">
            <option disabled value="">
              {{ voicesLoading ? $t("loading") : $t("file.audio.choose_a_voice") }}
            </option>
            <option v-for="voice in voices" :key="voice.voice_id" :value="voice.voice_id">
              {{ voice.name }}
            </option>
          </select>
          <label>{{ $t("file.audio.voice") }}</label>
        </div>
      </div>

      <div class="col-span-12">
        <div class="form-group-border active">
          <i class="pi pi-list"></i>
          <textarea
            v-model="lines"
            rows="3"
            placeholder=" "
            :disabled="!courseId || saving"
            @keydown.ctrl.enter.prevent="prepare()"
          ></textarea>
          <label>{{ $t(`quick_add.lines_${kind}`) }}</label>
        </div>
        <p class="mt-1 mb-0 flex gap-1.5 text-xs text-inactive">
          <i class="pi pi-info-circle mt-0.5 shrink-0" aria-hidden="true"></i>
          <span>{{
            courseId ? $t(`quick_add.hint_${kind}`) : $t("pages.courses.choose_course_first")
          }}</span>
        </p>
        <button
          type="button"
          class="btn btn-sm btn-outline-primary mt-2"
          :disabled="!courseId || !lines.trim() || saving"
          @click="prepare()"
        >
          <i class="bi bi-stars" aria-hidden="true"></i>
          {{ $t("quick_add.prepare") }}
        </button>
      </div>

      <!-- Подготовленные строки: можно поправить перед сохранением -->
      <div v-if="rows.length" class="col-span-12">
        <div class="flex flex-col gap-2">
          <div
            v-for="row in rows"
            :key="row.key"
            class="quick-add-row"
            :class="{ 'is-error': row.error, 'is-exists': row.existing }"
          >
            <div class="quick-add-fields" :class="{ 'is-word': isWord }">
              <input
                v-model="row.text"
                type="text"
                :aria-label="$t(isWord ? 'pages.dictionary.word' : 'pages.sentences.sentence')"
                :disabled="row.busy || saving"
                @change="onTextChange(row)"
              />
              <input
                v-if="isWord"
                v-model="row.transcription"
                type="text"
                :placeholder="$t('pages.dictionary.transcription')"
                :aria-label="$t('pages.dictionary.transcription')"
                :disabled="row.busy || saving || !!row.existing"
              />
              <!-- Переводы — на языках перевода курса -->
              <input
                v-for="code in rowLangs"
                :key="code"
                v-model="row.tr[code]"
                type="text"
                :placeholder="code"
                :aria-label="
                  isWord
                    ? $t('pages.dictionary.translate.word', { lang: $t('content_lang.' + code) })
                    : $t('pages.sentences.translate.phrase', { lang: $t('content_lang.' + code) })
                "
                :disabled="row.busy || saving || !!row.existing"
              />
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <label
                v-if="isWord && !row.existing"
                class="btn btn-sm"
                :class="row.image ? 'btn-light' : requireImage ? 'btn-outline-danger' : 'btn-light'"
                :title="row.image ? row.image.name : $t('quick_add.image')"
              >
                <i :class="row.image ? 'pi pi-check' : 'pi pi-image'" aria-hidden="true"></i>
                <input
                  type="file"
                  accept="image/*"
                  class="hidden"
                  :disabled="saving"
                  @change="row.image = $event.target.files[0] || null"
                />
              </label>
              <button
                type="button"
                class="btn btn-sm btn-light"
                :title="$t('quick_add.remove')"
                :aria-label="$t('quick_add.remove')"
                :disabled="saving"
                @click="removeRow(row)"
              >
                <i class="pi pi-trash" aria-hidden="true"></i>
              </button>
            </div>

            <p v-if="row.busy" class="quick-add-status text-corp">
              <i class="pi pi-spin pi-spinner" aria-hidden="true"></i>
              {{ $t("quick_add.translating") }}
            </p>
            <p v-else-if="row.error" class="quick-add-status text-danger">
              <i class="pi pi-exclamation-circle" aria-hidden="true"></i>
              {{ row.error }}
            </p>
            <p v-else-if="row.existing" class="quick-add-status text-inactive">
              <i class="pi pi-link" aria-hidden="true"></i>
              {{ $t(`quick_add.exists_${kind}`) }}
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-3 mt-3">
          <button
            type="button"
            class="btn btn-primary"
            :class="{ loading: saving }"
            :disabled="saving || !rows.length || rows.some((r) => r.busy) || !voiceId"
            @click="saveAll()"
          >
            <i class="pi pi-check" aria-hidden="true"></i>
            {{ $t("quick_add.save", { count: rows.length }) }}
          </button>
          <span v-if="saving" class="text-sm text-inactive">
            {{ $t("quick_add.saving", { done: savedCount, total: savingTotal }) }}
          </span>
        </div>
      </div>

      <p v-if="lastAdded" class="col-span-12 mb-0 text-sm text-success">
        <i class="pi pi-check-circle" aria-hidden="true"></i>
        {{ $t("quick_add.saved", { count: lastAdded }) }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { defaultContentCourse, rememberContentCourse } from "~/utils/contentCourse";

const props = defineProps({
  // word — словарь, sentence — фразы
  kind: { type: String, required: true },
  // Курсы, куда пользователь может добавлять (атрибуты словаря / фраз)
  courses: { type: Array, default: () => [] },
  // Форма фильтра окна выбора — для курса по умолчанию
  filterForm: { type: Object, default: null },
  // Задание только со словами с картинкой
  requireImage: { type: Boolean, default: false },
});

const emit = defineEmits(["added", "close"]);

const { $axiosPlugin } = useNuxtApp();
const { t } = useI18n();

const isWord = computed(() => props.kind === "word");
const api = computed(() => (isWord.value ? "dictionary" : "sentences"));
const field = computed(() => (isWord.value ? "word" : "sentence"));
const idKey = computed(() => (isWord.value ? "word_id" : "sentence_id"));

// Курс урока (страница урока) — в приоритете
const lessonCourseId = inject("lessonCourseId", ref(null));

const courseId = ref("");
// Языки перевода выбранного курса — поля перевода в строках
const rowLangs = useCourseLangs(() => ({ courseId: courseId.value || null }));
const pickCourse = () => {
  const ids = props.courses.map((c) => String(c.course_id));
  const lesson = lessonCourseId.value ? String(lessonCourseId.value) : "";
  courseId.value = ids.includes(lesson)
    ? lesson
    : defaultContentCourse(props.courses, props.filterForm);
};
watch(() => props.courses, pickCourse, { immediate: true });

const courseLang = computed(
  () => props.courses.find((c) => String(c.course_id) === courseId.value)?.target_lang || "",
);

// ===== Голоса озвучки =====
const voices = ref([]);
const voicesLoading = ref(false);
const voiceId = ref("");
const loadVoices = async () => {
  voicesLoading.value = true;
  try {
    const { data } = await $axiosPlugin.get("elevenlabs/list_voices");
    voices.value = data?.voices || [];
    if (!voiceId.value && voices.value.length) voiceId.value = voices.value[0].voice_id;
  } catch {
    voices.value = [];
  } finally {
    voicesLoading.value = false;
  }
};
onMounted(loadVoices);

// ===== Строки =====
const lines = ref("");
const rows = ref([]);
let keySeq = 0;

const errorText = (err) => {
  const data = err?.response?.data;
  if (data && typeof data === "object") {
    const first = Object.values(data).find((v) => Array.isArray(v) || typeof v === "string");
    if (Array.isArray(first)) return first[0];
    if (typeof first === "string") return first;
  }
  if (typeof data === "string" && data) return data;
  return t("quick_add.failed_row");
};

// Не больше limit запросов одновременно — сервису перевода и озвучки
const runPool = async (items, limit, worker) => {
  const queue = [...items];
  const runners = Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length) await worker(queue.shift());
  });
  await Promise.all(runners);
};

const sameText = (a, b) =>
  String(a || "").trim().toLocaleLowerCase() === String(b || "").trim().toLocaleLowerCase();

// Уже есть в этом курсе — выберем существующую запись, дубликат не создаём
const findExisting = async (text) => {
  const formData = new FormData();
  formData.append(field.value, text);
  formData.append("courses[]", courseId.value);
  formData.append("per_page", 20);
  const { data } = await $axiosPlugin.post(`${api.value}/get`, formData);
  return (data?.data || []).find((item) => sameText(item[field.value], text)) || null;
};

const fillRow = async (row) => {
  const text = row.text.trim();
  if (!text) return;
  row.busy = true;
  row.error = "";
  row.existing = null;
  try {
    const existing = await findExisting(text);
    if (row.text.trim() !== text) return; // текст успели поменять
    if (existing) {
      row.existing = existing;
      return;
    }
    const params = { text, course_id: courseId.value };
    if (isWord.value) params.transcription = true;
    const { data } = await $axiosPlugin.get("openai/translate", { params });
    if (row.text.trim() !== text) return;
    if (isWord.value && data?.transcription != null) row.transcription = data.transcription;
    rowLangs.value.forEach((code) => {
      if (data?.[code] != null) row.tr[code] = data[code];
    });
  } catch (err) {
    row.error = err?.response?.status === 422 ? errorText(err) : t("auto_translate.failed");
  } finally {
    if (row.text.trim() === text) row.busy = false;
  }
};

const prepare = async () => {
  const known = new Set(rows.value.map((r) => r.text.trim().toLocaleLowerCase()));
  const fresh = [];
  for (const line of lines.value.split(/\r?\n/)) {
    const text = line.trim().replace(/\s+/g, " ");
    const key = text.toLocaleLowerCase();
    if (!text || known.has(key)) continue;
    known.add(key);
    fresh.push(
      reactive({
        key: ++keySeq,
        text,
        transcription: "",
        // Переводы по тегам языков курса: { kk, ru, uz, … }
        tr: {},
        image: null,
        busy: false,
        error: "",
        existing: null,
      }),
    );
  }
  lines.value = "";
  lastAdded.value = 0;
  rows.value.push(...fresh);
  await runPool(fresh, 3, fillRow);
};

const onTextChange = (row) => {
  row.transcription = "";
  row.tr = {};
  fillRow(row);
};

const removeRow = (row) => {
  rows.value = rows.value.filter((r) => r !== row);
};

// Курс сменили — переводы и проверка на дубликаты зависят от его языка
watch(courseId, (id, old) => {
  if (!id || !old || !rows.value.length) return;
  runPool(rows.value, 3, (row) => {
    row.transcription = "";
    row.tr = {};
    return fillRow(row);
  });
});

// ===== Сохранение =====
const saving = ref(false);
const savedCount = ref(0);
const savingTotal = ref(0);
const lastAdded = ref(0);

const validateRow = (row) => {
  if (row.existing) return "";
  if (!row.text.trim() || rowLangs.value.some((code) => !(row.tr[code] || "").trim())) return t("quick_add.fill_fields");
  if (isWord.value && row.transcription.trim().length < 2) return t("quick_add.fill_fields");
  if (isWord.value && props.requireImage && !row.image) return t("quick_add.image_required");
  return "";
};

// Полная запись в том же виде, что в списке выбора
const loadSaved = async (id) => {
  const { data } = await $axiosPlugin.get(`${api.value}/get/${id}`);
  const { translates, operator, ...item } = data || {};
  return item;
};

const saveRow = async (row) => {
  try {
    if (row.existing) {
      emit("added", row.existing);
      removeRow(row);
      return true;
    }

    const prefix = isWord.value ? "new_word" : "new_sentence";
    const tts = await $axiosPlugin.get("elevenlabs/tts", {
      params: {
        text: row.text.trim(),
        voice_id: voiceId.value,
        ...(courseLang.value ? { lang: courseLang.value } : {}),
      },
    });

    const formData = new FormData();
    formData.append(field.value, row.text.trim());
    rowLangs.value.forEach((code) => formData.append(`${field.value}_${code}`, (row.tr[code] || "").trim()));
    if (isWord.value) formData.append("transcription", row.transcription.trim());
    formData.append("course_id", courseId.value);
    formData.append(`upload_${prefix}_audio_file`, "generate");
    formData.append(`generate_${prefix}_audio_file`, tts.data.base64);
    if (isWord.value) {
      formData.append(`upload_${prefix}_image_file`, row.image ? "true" : "false");
      if (row.image) formData.append(`${prefix}_image_file`, row.image);
    }
    formData.append("operation_type_id", isWord.value ? 9 : 11);

    const { data } = await $axiosPlugin.post(`${api.value}/add`, formData);
    emit("added", await loadSaved(data[idKey.value]));
    removeRow(row);
    return true;
  } catch (err) {
    row.error = errorText(err);
    return false;
  } finally {
    savedCount.value++;
  }
};

const saveAll = async () => {
  let invalid = false;
  for (const row of rows.value) {
    row.error = validateRow(row);
    if (row.error) invalid = true;
  }
  if (invalid) return;

  saving.value = true;
  savedCount.value = 0;
  savingTotal.value = rows.value.length;
  let added = 0;
  await runPool([...rows.value], 2, async (row) => {
    if (await saveRow(row)) added++;
  });
  saving.value = false;
  lastAdded.value = added;
  if (added) rememberContentCourse(courseId.value);
};
</script>

<style scoped>
.quick-add-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  border-radius: 0.75rem;
  border: 1px solid var(--cell-border);
}

.quick-add-row.is-error {
  border-color: rgb(239 68 68 / 0.6);
}

.quick-add-row.is-exists {
  opacity: 0.8;
}

.quick-add-fields {
  flex: 1 1 18rem;
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr;
  gap: 0.5rem;
  min-width: 0;
}

.quick-add-fields.is-word {
  grid-template-columns: 1fr 1fr 1fr 1fr;
}

.quick-add-fields input {
  width: 100%;
  min-width: 0;
  padding: 0.4rem 0.6rem;
  border-radius: 0.5rem;
  border: 1px solid var(--cell-border);
  background: transparent;
  font-size: 0.875rem;
}

.quick-add-status {
  flex-basis: 100%;
  margin: 0;
  font-size: 0.75rem;
}

@media (max-width: 640px) {
  .quick-add-fields,
  .quick-add-fields.is-word {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
