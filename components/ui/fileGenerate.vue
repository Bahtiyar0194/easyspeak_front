<template>
  <div ref="inputWrapper" class="flex flex-col gap-3">
    <!-- Голос — только для озвучки; картинку рисует ИИ по слову -->
    <voiceSelect
      v-if="isAudio"
      v-model="currentVoice"
      :lang="props.generateLang"
      :invalid="voiceMissing"
    />

    <div>
      <button
        type="button"
        class="btn btn-sm"
        :class="file ? 'btn-light' : 'btn-outline-primary'"
        :disabled="pending"
        @click="generateFile()"
      >
        <i
          :class="pending ? 'pi pi-spin pi-spinner' : file ? 'pi pi-refresh' : 'bi bi-stars'"
          aria-hidden="true"
        ></i>
        {{ file ? $t("file.regenerate") : $t("generate") }}
      </button>
    </div>

    <audioPlayerWithWave
      v-if="file && props.accept === 'audio'"
      :key="'audio_' + fileKey"
      :src="'data:audio/mpeg;base64,' + file"
    />

    <img
      v-if="file && props.accept === 'image'"
      :key="'image_' + fileKey"
      :src="'data:image/jpeg;base64,' + file"
      class="w-40 h-40 object-cover rounded-xl border"
      alt=""
    />
    <p v-if="!isAudio && !file && !pending" class="mb-0 text-xs text-inactive">{{ $t("file.image.generate_hint") }}</p>

    <p v-if="errorText && !file" class="text-danger text-sm mb-0">
      {{ errorText }}
    </p>

    <input type="hidden" :name="props.generateFileInputName" :value="file || ''" />
  </div>
</template>

<script setup>
import audioPlayerWithWave from "./audioPlayerWithWave.vue";
import voiceSelect from "./voiceSelect.vue";

const { t } = useI18n();
const inputWrapper = ref(null);
const { $axiosPlugin } = useNuxtApp();
const pending = ref(false);
const file = ref(null);
const fileKey = ref(0);
const error = ref(null);

const props = defineProps({
  accept: {
    type: String,
    required: true,
  },
  error: {
    type: [Object, Array, String],
    required: false,
  },
  generateText: {
    type: String,
    required: false,
    default: "",
  },
  // Изучаемый язык (код ISO 639-1) — подсказка озвучке
  generateLang: {
    type: String,
    required: false,
    default: "",
  },
  generateFileInputName: {
    type: String,
    required: false,
    default: "",
  },
  generateFileError: {
    type: String,
    required: false,
    default: "",
  },
  // Картинка: перевод слова (уточняет смысл) и курс (язык слова)
  generateMeaning: {
    type: String,
    required: false,
    default: "",
  },
  generateCourseId: {
    type: [String, Number],
    required: false,
    default: "",
  },
});

const isAudio = computed(() => props.accept === "audio");

// Голос выбирает пользователь — по умолчанию не выбран
const currentVoice = ref("");
const voiceMissing = ref(false);

// Текст ошибки из любого вида ответа. Раньше обращение к
// error.error.detail.message падало, если ошибка была строкой или null
const errorText = computed(() => {
  const local = error.value;
  if (typeof local === "string" && local) return local;
  if (local && typeof local === "object") {
    return (
      local.error?.detail?.message ||
      local.detail?.message ||
      local.message ||
      (typeof local.error === "string" ? local.error : "") ||
      t("file.generate_failed")
    );
  }
  const fromForm = props.error;
  if (Array.isArray(fromForm)) return fromForm[0] || "";
  if (typeof fromForm === "string") return fromForm;
  return "";
});

const generateFile = async () => {
  error.value = null;
  if (!props.generateText || !props.generateText.trim()) {
    error.value = props.generateFileError || t("file.generate_failed");
    return;
  }
  if (isAudio.value && !currentVoice.value) {
    voiceMissing.value = true;
    error.value = t("file.audio.voice_required");
    return;
  }
  pending.value = true;

  // Картинка к слову — рисует ИИ (предпросмотр; файл сохранится с формой)
  if (!isAudio.value) {
    await $axiosPlugin
      .post("dictionary/generate_image", {
        word: props.generateText.trim(),
        meaning: props.generateMeaning || null,
        course_id: props.generateCourseId,
      })
      .then((response) => {
        file.value = response.data.base64;
        fileKey.value++;
      })
      .catch((err) => {
        error.value = err.response?.data?.message || t("file.generate_failed");
      })
      .finally(() => {
        pending.value = false;
      });
    return;
  }

  await $axiosPlugin
    .get("elevenlabs/tts", {
      params: {
        text: props.generateText,
        voice_id: currentVoice.value,
        ...(props.generateLang ? { lang: props.generateLang } : {}),
      },
    })
    .then((response) => {
      file.value = response.data.base64;
      fileKey.value++;
    })
    .catch((err) => {
      // Ошибка сервиса — сообщение здесь, форма не теряется
      error.value = err.response?.data || t("file.generate_failed");
    })
    .finally(() => {
      pending.value = false;
    });
};

// Текст или голос поменялись — прежний результат больше не подходит
watch(
  () => props.generateText,
  (newVal) => {
    if (newVal) file.value = null;
  },
);

watch(currentVoice, (newVal, oldVal) => {
  if (newVal && oldVal) file.value = null;
  if (newVal) {
    voiceMissing.value = false;
    if (error.value === t("file.audio.voice_required")) error.value = null;
  }
});

const handleFormReset = () => {
  file.value = null;
  error.value = null;
  pending.value = false;
  currentVoice.value = "";
  voiceMissing.value = false;
};

let formElement = null;

onMounted(() => {
  // Отслеживаем сброс формы
  formElement = inputWrapper.value?.closest("form") || null;
  formElement?.addEventListener("reset", handleFormReset);
});

onBeforeUnmount(() => {
  formElement?.removeEventListener("reset", handleFormReset);
});
</script>
