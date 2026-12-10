<template>
  <div class="flex flex-col gap-1">
    <div class="form-group-border select active label-active">
      <i class="pi pi-microphone"></i>
      <select
        :value="props.modelValue"
        :disabled="props.disabled || loading || !voices.length"
        :aria-invalid="props.invalid || undefined"
        @change="emit('update:modelValue', $event.target.value)"
      >
        <option disabled value="">
          {{ loading ? $t("loading") : $t("file.audio.choose_a_voice") }}
        </option>
        <!-- По языку курса: носители языка, проверенные на языке, остальные -->
        <template v-if="grouped">
          <optgroup
            v-for="group in groups"
            :key="group.key"
            :label="$t('file.audio.voice_groups.' + group.key)"
          >
            <option v-for="voice in group.voices" :key="voice.voice_id" :value="voice.voice_id">
              {{ voice.name }}
            </option>
          </optgroup>
        </template>
        <template v-else>
          <option v-for="voice in voices" :key="voice.voice_id" :value="voice.voice_id">
            {{ voice.name }}
          </option>
        </template>
      </select>
      <label :class="{ 'label-error': props.invalid }">{{ $t("file.audio.voice") }}</label>
    </div>

    <p v-if="failed" class="mb-0 text-sm text-danger flex flex-wrap items-center gap-2">
      <i class="pi pi-exclamation-circle" aria-hidden="true"></i>
      {{ $t("file.voices_failed") }}
      <button type="button" class="auto-translate-btn" @click="load(true)">
        {{ $t("file.try_again") }}
      </button>
    </p>
  </div>
</template>

<script>
// Списки голосов по языку — один запрос на язык для всего приложения
// (на странице словаря полей с озвучкой бывает много)
const voiceRequests = new Map();
</script>

<script setup>
// Выбор голоса ElevenLabs. Голос по умолчанию не выбирается: его
// выбирает пользователь (родные для языка курса голоса — сверху)
const props = defineProps({
  modelValue: { type: String, default: "" },
  // Изучаемый язык курса (ISO 639-1)
  lang: { type: String, default: "" },
  disabled: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
});
const emit = defineEmits(["update:modelValue"]);

const { $axiosPlugin } = useNuxtApp();
const voices = ref([]);
const loading = ref(false);
const failed = ref(false);

const GROUPS = ["native", "speaks", "other"];
const groups = computed(() =>
  GROUPS.map((key) => ({ key, voices: voices.value.filter((v) => v.group === key) })).filter(
    (g) => g.voices.length,
  ),
);
// Без языка курса все голоса в одной группе — подписи не нужны
const grouped = computed(() => !!props.lang && groups.value.length > 1);

const load = async (force = false) => {
  const key = props.lang || "";
  loading.value = true;
  failed.value = false;
  try {
    if (!voiceRequests.has(key) || force) {
      voiceRequests.set(
        key,
        $axiosPlugin
          .get("elevenlabs/list_voices", { params: key ? { lang: key } : {} })
          .then((response) => response.data?.voices || []),
      );
    }
    voices.value = await voiceRequests.get(key);
    // Выбранный голос пропал из списка (удалён в ElevenLabs) — сбросить
    if (props.modelValue && !voices.value.some((v) => v.voice_id === props.modelValue)) {
      emit("update:modelValue", "");
    }
  } catch {
    voiceRequests.delete(key); // следующая попытка — новым запросом
    voices.value = [];
    failed.value = true;
  } finally {
    loading.value = false;
  }
};

watch(() => props.lang, () => load());
onMounted(() => load());
</script>
