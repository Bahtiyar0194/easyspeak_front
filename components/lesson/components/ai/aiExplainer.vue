<template>
  <div class="card ai-chat !rounded-2xl">
    <loader v-if="pendingChat" :className="'overlay'" :showPendingText="true" />

    <!-- Шапка -->
    <div class="ai-chat-head">
      <span class="ai-avatar" aria-hidden="true"><i class="bi bi-stars"></i></span>
      <div class="min-w-0 flex-1">
        <h4 class="mb-0 leading-tight">EasySpeak AI</h4>
        <p class="mb-0 text-xs text-inactive truncate">
          {{ $t("materials.chat." + props.explainMode + ".subtitle") }}
          <!-- Один язык — переключателя нет, язык разговора пишем здесь -->
          <template v-if="props.explainMode === 'speaking' && speakyLanguages.length === 1 && targetLangName">
            · {{ targetLangName }}
          </template>
        </p>
      </div>

      <!-- Speaky: изучаемый язык из курсов ученика -->
      <label
        v-if="props.explainMode === 'speaking' && speakyLanguages.length > 1"
        class="ai-lang-select"
      >
        <span class="sr-only">{{ $t("materials.chat.speaking.language") }}</span>
        <i class="pi pi-globe" aria-hidden="true"></i>
        <select v-model="targetLang" :disabled="pendingChat || pendingPrompt" @change="getChat">
          <option v-for="lang in speakyLanguages" :key="lang.code" :value="lang.code">
            {{ lang.name }}
          </option>
        </select>
        <!-- Стрелка: видно, что это выпадающий список -->
        <i class="pi pi-chevron-down ai-lang-chevron" aria-hidden="true"></i>
      </label>

      <!-- Автоозвучка ответов -->
      <button
        type="button"
        class="ai-head-btn"
        :class="{ active: !isMuted }"
        :aria-pressed="!isMuted"
        :title="isMuted ? $t('materials.chat.auto_voice_off') : $t('materials.chat.auto_voice_on')"
        :aria-label="isMuted ? $t('materials.chat.auto_voice_off') : $t('materials.chat.auto_voice_on')"
        @click="toggleMute"
      >
        <i :class="isMuted ? 'pi pi-volume-off' : 'pi pi-volume-up'" aria-hidden="true"></i>
      </button>

      <!-- Начать заново -->
      <button
        v-if="chat.length"
        type="button"
        class="ai-head-btn"
        :disabled="pendingPrompt || clearing"
        :title="$t('materials.chat.clear')"
        :aria-label="$t('materials.chat.clear')"
        @click="clearChat"
      >
        <i :class="clearing ? 'pi pi-spinner btn-loading-circle' : 'pi pi-refresh'" aria-hidden="true"></i>
      </button>
    </div>

    <!-- Сообщения -->
    <div class="px-4 pt-4">
      <scrollFadeContainer ref="scrollBox" :maxHeight="400" :fadeSize="60" @reach-top="loadOlder">
        <div ref="chatContainer" class="flex flex-col gap-4 pb-2" aria-live="polite">
          <!-- Более ранние сообщения: подгружаются при прокрутке вверх -->
          <div v-if="loadingOlder" class="ai-history-note" role="status">
            <i class="pi pi-spinner btn-loading-circle" aria-hidden="true"></i>
            {{ $t("loading") }}
          </div>
          <button
            v-else-if="hasMore"
            type="button"
            class="ai-history-note ai-history-more"
            @click="loadOlder"
          >
            <i class="pi pi-history" aria-hidden="true"></i>
            {{ $t("materials.chat.load_older") }}
          </button>

          <!-- История не загрузилась — здесь же, без ухода со страницы -->
          <div v-if="chatLoadFailed" class="ai-msg">
            <span class="ai-avatar sm" aria-hidden="true"><i class="bi bi-stars"></i></span>
            <div class="ai-bubble ai-error">
              <p class="mb-2">{{ $t("materials.chat.load_failed") }}</p>
              <button type="button" class="btn btn-sm btn-light" @click="getChat">
                <i class="pi pi-refresh" aria-hidden="true"></i>
                {{ $t("materials.chat.retry") }}
              </button>
            </div>
          </div>

          <!-- Приветствие, пока чат пустой -->
          <div v-else-if="chat.length === 0 && !pendingChat" class="ai-msg">
            <span class="ai-avatar sm" aria-hidden="true"><i class="bi bi-stars"></i></span>
            <div class="ai-bubble">
              <p class="mb-2 font-semibold">
                {{ $t("materials.chat.title", { name: authUser?.first_name }) }}
              </p>
              <p class="mb-0 whitespace-pre-line text-sm">
                {{
                  isOtherSpeakyLanguage
                    ? $t("materials.chat.speaking.description_any", { language: targetLangName })
                    : $t("materials.chat." + props.explainMode + ".description")
                }}
              </p>
            </div>
          </div>

          <template v-for="(message, index) in chat" :key="message.uuid">
            <!-- Разделитель по дням -->
            <div v-if="dayLabel(index)" class="ai-day" role="separator">
              <span>{{ dayLabel(index) }}</span>
            </div>

            <!-- Сообщение пользователя -->
            <div v-if="message.user_prompt" class="user-msg">
              <div class="flex flex-col items-end gap-1 max-w-full">
                <div
                  class="user-bubble"
                  :data-u-message-id="message.uuid"
                  v-html="sanitize(message.user_prompt)"
                ></div>
                <span v-if="timeOf(message)" class="ai-time">{{ timeOf(message) }}</span>
              </div>
            </div>

            <!-- Ответ не пришёл — ошибка прямо в чате, вопрос можно отправить снова -->
            <div v-if="message.failed" class="ai-msg">
              <span class="ai-avatar sm" aria-hidden="true"><i class="bi bi-stars"></i></span>
              <div class="ai-bubble ai-error">
                <p class="mb-2">{{ message.errorText || $t("materials.chat.send_failed") }}</p>
                <button
                  type="button"
                  class="btn btn-sm btn-light"
                  :disabled="pendingPrompt"
                  @click="retryPrompt(message)"
                >
                  <i class="pi pi-refresh" aria-hidden="true"></i>
                  {{ $t("materials.chat.retry") }}
                </button>
              </div>
            </div>

            <!-- Ответ AI -->
            <div v-if="message.ai_content" class="ai-msg">
              <span class="ai-avatar sm" aria-hidden="true"><i class="bi bi-stars"></i></span>
              <div class="flex-1 min-w-0 flex flex-col gap-2">
                <!-- Пока печатается — нажатие показывает ответ целиком -->
                <div
                  class="ai-bubble ai-content"
                  :class="{ 'cursor-pointer': message.typing }"
                  :data-ai-message-id="message.uuid"
                  :title="message.typing ? $t('materials.chat.show_all') : undefined"
                  v-html="sanitize(message.ai_content)"
                  @click="message.typing && finishTyping(message)"
                ></div>

                <template v-if="message.ai_content !== '...'">
                  <!-- lazy: озвучка грузится (и генерируется) только по «▶» -->
                  <audioPlayerWithWave
                    :lazy="true"
                    :src="audioUrl(message.uuid)"
                  />

                  <div class="ai-actions">
                    <button
                      type="button"
                      class="ai-action"
                      @click="copyText(message.uuid)"
                      :title="message.copied ? $t('copied') : $t('copy')"
                      :aria-label="message.copied ? $t('copied') : $t('copy')"
                    >
                      <i
                        class="pi"
                        :class="message.copied ? 'pi-check text-success' : 'pi-clone'"
                      ></i>
                    </button>
                    <button
                      type="button"
                      class="ai-action"
                      :class="{ active: message.like === 1 }"
                      @click="sendFeedback(message.like === 1 ? null : 1, message.uuid)"
                      :title="$t('like')"
                      :aria-label="$t('like')"
                      :aria-pressed="message.like === 1"
                    >
                      <i
                        class="pi"
                        :class="message.like === 1 ? 'pi-thumbs-up-fill' : 'pi-thumbs-up'"
                      ></i>
                    </button>
                    <button
                      type="button"
                      class="ai-action"
                      :class="{ active: message.like === 0 }"
                      @click="sendFeedback(message.like === 0 ? null : 0, message.uuid)"
                      :title="$t('dislike')"
                      :aria-label="$t('dislike')"
                      :aria-pressed="message.like === 0"
                    >
                      <i
                        class="pi"
                        :class="message.like === 0 ? 'pi-thumbs-down-fill' : 'pi-thumbs-down'"
                      ></i>
                    </button>
                    <span v-if="timeOf(message)" class="ai-time ml-auto">{{ timeOf(message) }}</span>
                  </div>
                </template>
              </div>
            </div>
          </template>

          <!-- «Печатает…» пока ждём ответ -->
          <div v-if="pendingPrompt && !pendingAudio" class="ai-msg">
            <span class="ai-avatar sm" aria-hidden="true"><i class="bi bi-stars"></i></span>
            <div class="ai-bubble ai-typing" :aria-label="$t('thinking')">
              <span></span><span></span><span></span>
            </div>
          </div>
        </div>
      </scrollFadeContainer>
    </div>

    <!-- Ввод -->
    <div class="p-4">
      <!-- Подсказки — только пока разговор не начался -->
      <div
        v-if="prompts.length && chat.length === 0 && !pendingPrompt && !recording && !pendingChat"
        class="ai-chips"
      >
        <button
          type="button"
          v-for="prompt in prompts"
          :key="prompt"
          @click="usePrompt(prompt)"
          class="ai-chip"
        >
          {{ prompt }}
        </button>
      </div>

      <form class="ai-input" @submit.prevent="sendPrompt()">
        <div v-if="pendingPrompt === true || recording === true" class="flex-1 pl-2 py-1.5">
          <p class="mb-0 select-none flex items-center gap-2" :class="recording ? 'text-danger' : 'text-inactive'">
            <span v-if="recording" class="live-dot !w-2.5 !h-2.5" aria-hidden="true"></span>
            <span class="dots">
              {{
                pendingPrompt === true
                  ? pendingAudio === true
                    ? $t("handling")
                    : $t("thinking")
                  : tapMode
                    ? $t("materials.chat.tap_to_stop")
                    : $t("recording")
              }}
              <span class="blink animation-delay:0s">.</span>
              <span class="blink animation-delay:0.3s">.</span>
              <span class="blink animation-delay:0.6s">.</span>
            </span>
          </p>
        </div>
        <!-- Enter — отправить, Shift+Enter — новая строка; высота растёт до 5 строк -->
        <textarea
          v-else
          ref="promptInputRef"
          class="ai-textarea"
          rows="1"
          maxlength="2000"
          :placeholder="$t('type_your_message')"
          :aria-label="$t('type_your_message')"
          enterkeyhint="send"
          autocomplete="off"
          v-model="promptInput"
          @input="autoResize"
          @keydown.enter="onEnter"
        ></textarea>

        <!-- Пустое поле — микрофон: удерживать или нажать (и нажать ещё раз) -->
        <button
          type="button"
          v-if="promptInput.trim() === ''"
          @pointerdown="onMicDown"
          @pointerup="onMicUp"
          @pointerleave="onMicLeave"
          @pointercancel="onMicLeave"
          @keydown.enter.prevent="onMicKey"
          @keydown.space.prevent="onMicKey"
          @contextmenu.prevent
          class="ai-send"
          :class="{ recording: recording, disabled: pendingPrompt === true }"
          :title="$t('materials.chat.mic_hint')"
          :aria-label="recording ? $t('materials.chat.tap_to_stop') : $t('materials.chat.mic_hint')"
          :aria-pressed="recording"
        >
          <i
            :class="
              pendingPrompt === true
                ? 'pi pi-spinner btn-loading-circle'
                : recording === true
                  ? 'bi bi-mic-fill'
                  : 'bi bi-mic'
            "
          ></i>

          <tooltip :show="tooltipIsShow" :title="tooltipTitle" :className="''" />
        </button>
        <button
          type="submit"
          v-else
          class="ai-send primary"
          :class="{ disabled: pendingPrompt === true }"
          :disabled="pendingPrompt === true"
          :title="$t('pages.conference.send')"
          :aria-label="$t('pages.conference.send')"
        >
          <i
            :class="
              pendingPrompt === true ? 'pi pi-spinner btn-loading-circle' : 'pi pi-arrow-up'
            "
          ></i>
        </button>
      </form>
      <p
        v-if="promptInput === '' && !recording && !pendingPrompt"
        class="mb-0 mt-2 text-xs text-inactive text-center"
      >
        <i class="bi bi-mic" aria-hidden="true"></i>
        {{ $t("materials.chat.mic_hint") }}
      </p>
    </div>
  </div>
</template>
<script setup>
import { useRouter } from "nuxt/app";
import { playAudio, stopAudio } from "../../../../utils/playAudio";
import { debounceHandler } from "../../../../utils/debounceHandler";
import { sanitize } from "../../../../utils/sanitize";
import { useAudioRecorder } from "../../../../composables/useAudioRecorder";
import { useNotify } from "~/composables/useNotify";
import { useConfirm } from "~/composables/useConfirm";
import Typed from "typed.js";
import loader from "../../../ui/loader.vue";
import scrollFadeContainer from "../../../ui/scrollFadeContainer.vue";
import tooltip from "../../../ui/tooltip.vue";
import audioPlayerWithWave from "../../../ui/audioPlayerWithWave.vue";
import { onMounted, inject } from "vue";

const props = defineProps({
  explainMode: {
    type: String,
    required: true,
  },
  material: {
    type: Object,
    required: false,
  },
});

const config = useRuntimeConfig();
const router = useRouter();
const { $axiosPlugin } = useNuxtApp();
const { startRecording, stopRecording, isSilentBlob, getFileExtension } =
  useAudioRecorder();
const authUser = useSanctumUser();
const { t, locale, localeProperties } = useI18n();
const notify = useNotify();
const confirm = useConfirm();

// ===== Изучаемый язык =====
// Speaky — язык из курсов ученика (переключатель в шапке), объяснение
// материала — язык курса урока (страница урока делает provide)
const speakyLanguages = ref([]);
const speakyLang = ref("");
const lessonTargetLang = inject("courseTargetLang", ref(""));

const targetLang = computed({
  get: () => (props.explainMode === "speaking" ? speakyLang.value : lessonTargetLang.value || ""),
  set: (value) => {
    speakyLang.value = value;
  },
});

const targetLangName = computed(
  () => speakyLanguages.value.find((l) => l.code === targetLang.value)?.name || "",
);

// Speaky не на английском — приветствие и подсказки под выбранный язык
const isOtherSpeakyLanguage = computed(
  () => props.explainMode === "speaking" && !!targetLang.value && targetLang.value !== "en",
);

const getSpeakyLanguages = async () => {
  try {
    const response = await $axiosPlugin.get("/speaking/languages");
    speakyLanguages.value = response.data.languages || [];
    speakyLang.value = response.data.default || speakyLanguages.value[0]?.code || "";
  } catch (e) {
    speakyLanguages.value = [];
    speakyLang.value = "";
  }
};

const prompts = computed(() =>
  props.explainMode === "material"
    ? [
        t("materials.chat.material.prompts.explain"),
        t("materials.chat.material.prompts.example"),
      ]
    : [
        t("materials.chat.speaking.prompts.text_1"),
        t("materials.chat.speaking.prompts.text_2"),
        t("materials.chat.speaking.prompts.text_3"),
        isOtherSpeakyLanguage.value
          ? t("materials.chat.speaking.prompts.text_4_any", { language: targetLangName.value })
          : t("materials.chat.speaking.prompts.text_4"),
      ],
);

// ===== Состояние чата =====
const chatContainer = ref(null);
const scrollBox = ref(null);
const chat = ref([]);
const pendingChat = ref(false);
const chatLoadFailed = ref(false);
const pendingPrompt = ref(false);
const pendingAudio = ref(false);
const clearing = ref(false);

const promptInput = ref("");
const promptInputRef = ref(null);

const audioUrl = (uuid) =>
  config.public.apiBase + "/" + props.explainMode + "/audio_explain/" + uuid;

// ===== Поле ввода: растёт до 5 строк, Enter — отправить =====
const autoResize = () => {
  const el = promptInputRef.value;
  if (!el) return;
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 132) + "px";
};

const resetInputHeight = () => nextTick(autoResize);

const onEnter = (event) => {
  // Shift+Enter — перенос строки; во время набора иероглифов (IME) не отправляем
  if (event.shiftKey || event.isComposing) return;
  event.preventDefault();
  sendPrompt();
};

// Подсказка-заготовка: подставляем в поле и ставим курсор — можно дописать
const usePrompt = (prompt) => {
  promptInput.value = prompt;
  nextTick(() => {
    autoResize();
    promptInputRef.value?.focus();
  });
};

// ===== Время сообщений и разделители по дням =====
const dateOf = (message) => (message?.created_at ? new Date(message.created_at) : null);

const sameDay = (a, b) =>
  a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const dayLabel = (index) => {
  const current = dateOf(chat.value[index]);
  if (!current || isNaN(current)) return "";
  const previous = index > 0 ? dateOf(chat.value[index - 1]) : null;
  if (previous && sameDay(previous, current)) return "";

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (sameDay(current, today)) return t("materials.chat.today");
  if (sameDay(current, yesterday)) return t("materials.chat.yesterday");
  return current.toLocaleDateString(locale.value === "kk" ? "kk-KZ" : "ru-RU", {
    day: "numeric",
    month: "long",
    ...(current.getFullYear() !== today.getFullYear() ? { year: "numeric" } : {}),
  });
};

const timeOf = (message) => {
  const d = dateOf(message);
  if (!d || isNaN(d)) return "";
  return d.toLocaleTimeString(locale.value === "kk" ? "kk-KZ" : "ru-RU", { hour: "2-digit", minute: "2-digit" });
};

// ===== Печать ответа: нажатие показывает ответ целиком =====
let typedInstance = null;

const finishTyping = (message) => {
  if (typedInstance) {
    typedInstance.destroy();
    typedInstance = null;
  }
  if (message?.fullContent) message.ai_content = message.fullContent;
  if (message) message.typing = false;
};

const initTyped = (message) => {
  const el = chatContainer.value?.querySelector(`[data-ai-message-id="${message.uuid}"]`);
  if (!el) {
    finishTyping(message);
    return;
  }

  message.typing = true;
  typedInstance = new Typed(el, {
    strings: [message.fullContent],
    contentType: "html",
    typeSpeed: 5,
    loop: false,
    showCursor: false,
    onComplete: () => finishTyping(message),
  });
};

// ===== Автоозвучка ответов (выбор запоминается в этом браузере) =====
const MUTE_KEY = "ai_chat_muted";
const readMuted = () => {
  try {
    return localStorage.getItem(MUTE_KEY) !== "0";
  } catch (e) {
    return true;
  }
};
const isMuted = ref(true);

const toggleMute = () => {
  isMuted.value = !isMuted.value;
  try {
    localStorage.setItem(MUTE_KEY, isMuted.value ? "1" : "0");
  } catch (e) {
    // хранилище недоступно — выбор действует до перезагрузки
  }
  if (isMuted.value === true) stopAudio();
};

// ===== Подсказки у микрофона =====
const tooltipTitle = ref("");
const tooltipIsShow = ref(false);
let tooltipTimer = null;

const showTooltip = (title, duration = 2000) => {
  tooltipTitle.value = title;
  tooltipIsShow.value = true;

  stopAudio();
  playAudio("/audio/error-short.mp3", { onEnded: () => {}, onLoading: () => {} });

  if (tooltipTimer) clearTimeout(tooltipTimer);
  tooltipTimer = setTimeout(() => {
    tooltipIsShow.value = false;
    tooltipTimer = null;
  }, duration);
};

const getRecordingErrorMessage = (error) => {
  if (error?.name === "NotAllowedError") return t("mic_access_denied");
  if (error?.name === "NotFoundError") return t("mic_not_found");
  return t("mic_record_failed");
};

// ===== Запись голоса: удерживать ИЛИ нажать / нажать ещё раз =====
let pressTime = 0;
const recording = ref(false);
const stoppingRecord = ref(false);
// Короткое нажатие включает «режим нажатия»: запись идёт, пока не нажмут снова
const tapMode = ref(false);
const TAP_MS = 350;

const startRecord = async () => {
  if (pendingPrompt.value === true || recording.value === true) return;

  stoppingRecord.value = false;
  stopAudio();

  try {
    await startRecording();
    recording.value = true;
    pressTime = Date.now();
    playAudio("/audio/rec-start.mp3", { onEnded: () => {}, onLoading: () => {} });
  } catch (error) {
    recording.value = false;
    tapMode.value = false;
    pressTime = 0;
    showTooltip(getRecordingErrorMessage(error), 3000);
  }
};

const onMicDown = (event) => {
  if (event.button !== undefined && event.button !== 0) return;
  // Идёт запись в режиме нажатия — это второе нажатие: стоп и отправка
  if (recording.value && tapMode.value) {
    stopRecord();
    return;
  }
  tapMode.value = false;
  startRecord();
};

const onMicUp = () => {
  if (!recording.value || tapMode.value) return;
  // Отпустили сразу — это нажатие, а не удержание: продолжаем запись
  if (Date.now() - pressTime < TAP_MS) {
    tapMode.value = true;
    return;
  }
  stopRecord();
};

// Палец ушёл с кнопки: при удержании — стоп, в режиме нажатия — запись идёт
const onMicLeave = () => {
  if (recording.value && !tapMode.value) stopRecord();
};

// С клавиатуры: Enter / пробел — начать, ещё раз — закончить
const onMicKey = () => {
  if (recording.value) {
    stopRecord();
  } else {
    tapMode.value = true;
    startRecord();
  }
};

const stopRecord = async () => {
  if (recording.value === false || stoppingRecord.value === true) return;

  recording.value = false;
  tapMode.value = false;
  stoppingRecord.value = true;
  const recordDuration = Date.now() - pressTime;

  let blob = null;

  try {
    blob = await stopRecording();
  } catch (error) {
    showTooltip(getRecordingErrorMessage(error), 3000);
    return;
  } finally {
    stoppingRecord.value = false;
    pressTime = 0;
  }

  if (!blob) return;

  if (recordDuration < 500) {
    showTooltip(t("recording_too_short"), 3000);
    return;
  } else if (recordDuration > 20000) {
    showTooltip(t("recording_too_long"), 3000);
    return;
  }

  if (await isSilentBlob(blob)) {
    showTooltip(t("recording_silent"), 3000);
    return;
  }

  pendingPrompt.value = true;
  pendingAudio.value = true;

  stopAudio();
  playAudio("/audio/rec-stop.mp3", { onEnded: () => {}, onLoading: () => {} });

  const formData = new FormData();
  formData.append("audio", blob, `speech.${getFileExtension(blob.type)}`);
  // Подсказка распознаванию: изучаемый язык (или русский / казахский)
  if (targetLang.value) formData.append("target_lang", targetLang.value);

  promptInput.value = "";

  try {
    const response = await $axiosPlugin.post("/openai/stt", formData);
    promptInput.value = response.data.text || "";
    resetInputHeight();
  } catch (err) {
    // Не распознали — подсказка у микрофона, со страницы не уходим
    showTooltip(t("materials.chat.stt_failed"), 3000);
  } finally {
    pendingPrompt.value = false;
    pendingAudio.value = false;
  }
};

// ===== Действия с ответом =====
const copyText = async (uuid) => {
  const mess = chat.value.find((m) => m.uuid === uuid);
  if (!mess) return;

  const temp = document.createElement("div");
  temp.innerHTML = sanitize(mess.ai_content);
  const text = temp.innerText;

  try {
    const item = new ClipboardItem({
      "text/html": new Blob([sanitize(mess.ai_content)], { type: "text/html" }),
      "text/plain": new Blob([text], { type: "text/plain" }),
    });
    await navigator.clipboard.write([item]);
  } catch (e) {
    // Браузер без ClipboardItem — хотя бы текстом
    await navigator.clipboard?.writeText(text);
  }

  mess.copied = true;
  setTimeout(() => {
    mess.copied = null;
  }, 3000);
};

const sendFeedback = async (like, uuid) => {
  const mess = chat.value.find((m) => m.uuid === uuid);
  if (mess) {
    mess.like = like;
    debounceFeedback(mess.like, uuid);
  }
};

const debounceFeedback = debounceHandler(async (like, uuid) => {
  const formData = new FormData();
  if (like !== null) formData.append("feedback", like);

  try {
    await $axiosPlugin.post("/" + props.explainMode + "/feedback/" + uuid, formData);
  } catch (err) {
    notify("warning", t("materials.chat.feedback_failed"));
  }
}, 1000);

// ===== Отправка вопроса =====
const nowIso = () => new Date().toISOString();

// Отправить текст вопроса; userMessage — уже показанное сообщение (повтор)
const requestAnswer = async (text, userMessage) => {
  pendingPrompt.value = true;
  userMessage.failed = false;

  const formData = new FormData();
  formData.append("lang", localeProperties.value.name);
  formData.append("prompt", text);
  if (props.explainMode === "speaking" && targetLang.value) {
    formData.append("target_lang", targetLang.value);
  }
  if (props.explainMode === "material") {
    // Серверу нужен только id: сам материал он берёт из базы
    formData.append("material", JSON.stringify({ lesson_material_id: props.material.lesson_material_id }));
  }

  try {
    const response = await $axiosPlugin.post(props.explainMode + "/explain", formData);

    const answer = reactive({
      uuid: response.data.uuid,
      ai_content: "...", // Заглушка под анимацию печати
      fullContent: response.data.text,
      created_at: nowIso(),
      typing: false,
    });
    chat.value.push(answer);

    await nextTick();
    initTyped(answer);

    if (isMuted.value === false) {
      playAudio(audioUrl(response.data.uuid), { onEnded: () => {}, onLoading: () => {} });
    }
  } catch (err) {
    userMessage.failed = true;
    userMessage.retryText = text;
    userMessage.errorText =
      err.response?.status === 422
        ? t("materials.chat.too_long")
        : err.response?.status === 404
          ? t("materials.chat.not_available")
          : t("materials.chat.send_failed");
  } finally {
    pendingPrompt.value = false;
  }
};

const sendPrompt = async () => {
  if (pendingPrompt.value) return;
  const text = promptInput.value.trim();
  if (text === "") return;

  // Печатался прошлый ответ — показываем его целиком
  const typing = chat.value.find((m) => m.typing);
  if (typing) finishTyping(typing);

  const userMessage = reactive({
    uuid: crypto.randomUUID(),
    user_prompt: text,
    created_at: nowIso(),
    failed: false,
  });
  chat.value.push(userMessage);

  promptInput.value = "";
  resetInputHeight();

  await requestAnswer(text, userMessage);
};

const retryPrompt = (message) => {
  if (pendingPrompt.value || !message.retryText) return;
  requestAnswer(message.retryText, message);
};

// ===== История чата порциями, как в мессенджерах =====
// Сначала последние 20 сообщений, при прокрутке вверх — более ранние
const hasMore = ref(false);
const loadingOlder = ref(false);

const chatUrl = () =>
  props.explainMode === "material"
    ? "/material/get_chat/" + props.material.lesson_material_id
    : "/speaking/get_chat";

const chatParams = (extra = {}) => ({
  // Speaky: история — отдельно по каждому языку
  ...(props.explainMode === "speaking" && targetLang.value ? { target_lang: targetLang.value } : {}),
  ...extra,
});

const getChat = async () => {
  pendingChat.value = true;
  chatLoadFailed.value = false;
  hasMore.value = false;

  try {
    const response = await $axiosPlugin.get(chatUrl(), { params: chatParams() });
    chat.value = response.data.messages || [];
    hasMore.value = response.data.has_more === true;
    pendingChat.value = false;
    await nextTick();
    scrollBox.value?.scrollToBottom(false);
  } catch (err) {
    // Ошибка — сообщение с «Повторить» прямо в чате, а не переход на /error
    chat.value = [];
    chatLoadFailed.value = true;
    pendingChat.value = false;
  }
};

// Более ранние сообщения — сверху; позиция прокрутки не прыгает
const loadOlder = async () => {
  if (!hasMore.value || loadingOlder.value || pendingChat.value || !chat.value.length) return;
  loadingOlder.value = true;

  const el = scrollBox.value?.getElement?.();
  const heightBefore = el ? el.scrollHeight : 0;

  try {
    const response = await $axiosPlugin.get(chatUrl(), {
      params: chatParams({ before: chat.value[0].uuid }),
    });
    const older = response.data.messages || [];
    hasMore.value = response.data.has_more === true;
    chat.value = [...older, ...chat.value];
    await nextTick();
    if (el) el.scrollTop += el.scrollHeight - heightBefore;
  } catch (e) {
    // Не удалось — кнопка «Показать ранние» остаётся, можно повторить
  } finally {
    loadingOlder.value = false;
  }
};

// «Начать заново»: стереть свою историю (у Speaky — на выбранном языке)
const clearChat = async () => {
  const ok = await confirm({
    title: t("materials.chat.clear"),
    message:
      props.explainMode === "speaking"
        ? t("materials.chat.clear_confirm_speaking")
        : t("materials.chat.clear_confirm_material"),
    confirmText: t("materials.chat.clear"),
    danger: true,
  });
  if (!ok) return;

  clearing.value = true;
  try {
    const url =
      props.explainMode === "material"
        ? "/material/clear_chat/" + props.material.lesson_material_id
        : "/speaking/clear_chat";
    await $axiosPlugin.post(url, chatParams());
    stopAudio();
    chat.value = [];
    hasMore.value = false;
  } catch (e) {
    notify("danger", t("materials.chat.clear_failed"));
  } finally {
    clearing.value = false;
  }
};

onMounted(async () => {
  isMuted.value = readMuted();
  if (props.explainMode === "speaking") await getSpeakyLanguages();
  getChat();
});

onBeforeUnmount(() => {
  if (typedInstance) typedInstance.destroy();
  if (tooltipTimer) clearTimeout(tooltipTimer);
  stopAudio();
});

// Вниз — только когда сообщение добавилось в конец (свой вопрос, ответ ИИ),
// а не при подгрузке ранних сверху
watch(
  () => chat.value.at(-1)?.uuid,
  async (uuid, previous) => {
    if (!uuid || !previous) return;
    await nextTick();
    scrollBox.value?.scrollToBottom(true);
  },
);
</script>
