<template>
  <!-- Ошибка: крупный код со значком, понятный текст, кнопки «куда дальше»
       и свёрнутые подробности для поддержки. Используется в error.vue
       (404, сбой отрисовки) и на странице /error (ошибки API) -->
  <section class="error-state" :class="{ 'is-compact': compact }" role="alert">
    <div class="error-glow" aria-hidden="true"></div>

    <div class="error-code" aria-hidden="true">
      <template v-if="digits">
        <span>{{ digits[0] }}</span>
        <span class="error-code-mid"><i :class="kindIcon"></i></span>
        <span>{{ digits[2] }}</span>
      </template>
      <span v-else class="error-code-mid is-solo"><i :class="kindIcon"></i></span>
    </div>

    <h1 class="error-title">{{ $t(`errors.page.${kind}_title`) }}</h1>
    <p class="error-text">{{ $t(`errors.page.${kind}_text`) }}</p>

    <div v-if="kind === 'unauthorized'" class="error-actions">
      <span class="error-redirect">
        <i class="pi pi-spinner pi-spin" aria-hidden="true"></i>
      </span>
    </div>

    <div v-else class="error-actions">
      <button type="button" class="btn btn-primary" @click="leave(primary.to)">
        <i :class="primary.icon"></i>
        {{ $t(primary.label) }}
      </button>

      <button v-if="secondary" type="button" class="btn btn-light" @click="secondary.action">
        <i :class="secondary.icon"></i>
        {{ $t(secondary.label) }}
      </button>

      <button v-if="showBack" type="button" class="btn btn-light" @click="goBack">
        <i class="pi pi-arrow-left"></i>
        {{ $t("errors.page.back") }}
      </button>
    </div>

    <!-- Подробности — для письма в поддержку; обычному пользователю не мешают -->
    <div v-if="hasDetails" class="error-details">
      <button
        type="button"
        class="error-details-toggle"
        :aria-expanded="detailsOpen"
        @click="detailsOpen = !detailsOpen"
      >
        <i class="pi pi-info-circle" aria-hidden="true"></i>
        {{ $t("errors.page.details") }}
        <i :class="detailsOpen ? 'pi pi-angle-up' : 'pi pi-angle-down'" aria-hidden="true"></i>
      </button>

      <transition name="error-details">
        <div v-if="detailsOpen" class="error-details-box">
          <p class="error-details-hint">
            {{ $t("errors.page.support") }}
            <a :href="'mailto:' + $contacts.email">{{ $contacts.email }}</a>
          </p>
          <dl>
            <template v-for="row in detailRows" :key="row.label">
              <dt>{{ row.label }}</dt>
              <dd>{{ row.value }}</dd>
            </template>
          </dl>
          <button type="button" class="btn btn-light error-copy" @click="copyDetails">
            <i :class="copied ? 'pi pi-check' : 'pi pi-copy'"></i>
            {{ copied ? $t("copied") : $t("copy") }}
          </button>
        </div>
      </transition>
    </div>
  </section>
</template>

<script setup>
import { usePublicPath } from "~/composables/usePublicPath";

const props = defineProps({
  // HTTP-код; пусто — нет ответа сервера (сеть)
  status: { type: [Number, String], default: null },
  message: { type: String, default: "" },
  url: { type: String, default: "" },
  // Адрес, где случилась ошибка (для подробностей и выбора кнопок)
  path: { type: String, default: "" },
  // page — ошибка на этом же адресе (error.vue): «Попробовать снова» = обновить;
  // redirect — страница /error: «Попробовать снова» = вернуться на прошлую
  mode: { type: String, default: "page" },
  // Уход со страницы ошибки: в error.vue — через clearError
  leave: { type: Function, default: (to) => navigateTo(to) },
  compact: { type: Boolean, default: false },
});

const { t } = useI18n();
const authUser = useSanctumUser();
const publicPath = usePublicPath();

const code = computed(() => Number(props.status) || 0);
const kind = computed(() => {
  if (!code.value) return "network";
  if (code.value === 404) return "not_found";
  if (code.value === 403) return "forbidden";
  if (code.value === 401) return "unauthorized";
  if (code.value >= 500) return "server";
  return "bad_request";
});

const ICONS = {
  not_found: "pi pi-compass",
  forbidden: "pi pi-lock",
  unauthorized: "pi pi-sign-in",
  server: "pi pi-bolt",
  network: "pi pi-wifi",
  bad_request: "pi pi-exclamation-triangle",
};
const kindIcon = computed(() => ICONS[kind.value]);
// «4 ◎ 4», «5 ⚡ 0»; без кода — один значок
const digits = computed(() => (code.value >= 100 && code.value <= 999 ? String(code.value) : null));

const inDashboard = computed(() => /^\/dashboard(\/|$)/.test(props.path));
// В кабинет — из кабинета и вошедшим пользователям, иначе на главную
const toDashboard = computed(() => inDashboard.value || (props.mode === "redirect" && !!authUser.value));

const primary = computed(() =>
  toDashboard.value
    ? { to: "/dashboard", icon: "pi pi-th-large", label: "errors.page.to_dashboard" }
    : { to: publicPath("/"), icon: "pi pi-home", label: "pages.home.to" },
);

const canGoBack = ref(false);
const goBack = () => {
  if (props.mode === "page") clearError();
  window.history.back();
};
const retry = () => (props.mode === "page" ? window.location.reload() : goBack());

const secondary = computed(() => {
  if (kind.value === "not_found") {
    return toDashboard.value
      ? null
      : { icon: "pi pi-book", label: "pages.courses.go_to_courses", action: () => props.leave(publicPath("/courses")) };
  }
  if (["server", "network"].includes(kind.value)) {
    return { icon: "pi pi-refresh", label: "errors.page.retry", action: retry };
  }
  return null;
});
// «Назад», если он не дублирует «Попробовать снова» (на /error это одно и то же)
const showBack = computed(
  () => canGoBack.value && !(props.mode === "redirect" && ["server", "network"].includes(kind.value)),
);

// Подробности
const detailsOpen = ref(false);
const copied = ref(false);
const hasDetails = computed(() => !!(props.message || props.url) || (kind.value !== "not_found" && !!props.path));
const detailRows = ref([]);
const buildRows = () => [
  code.value ? { label: t("errors.error_code"), value: String(code.value) } : null,
  props.message ? { label: "Message", value: props.message } : null,
  props.url ? { label: "API", value: props.url } : null,
  { label: "Page", value: props.path || window.location.pathname },
  { label: "Time", value: new Date().toLocaleString() },
].filter(Boolean);

const copyDetails = async () => {
  const text = detailRows.value.map((r) => `${r.label}: ${r.value}`).join("\n");
  try {
    await navigator.clipboard.writeText(text);
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch (e) {
    // буфер обмена недоступен — текст виден, его можно выделить
  }
};

onMounted(() => {
  canGoBack.value = window.history.length > 1;
  detailRows.value = buildRows();
});
</script>

<style scoped>
.error-state {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 4rem 1rem 5rem;
  text-align: center;
}

.error-state.is-compact {
  padding: 2rem 1rem;
}

.error-glow {
  position: absolute;
  top: 0;
  left: 50%;
  width: 520px;
  height: 520px;
  max-width: 90vw;
  transform: translateX(-50%);
  border-radius: 9999px;
  background: radial-gradient(circle, rgb(var(--corp) / 0.22), rgb(139 92 246 / 0.12) 45%, transparent 70%);
  filter: blur(40px);
  pointer-events: none;
}

.error-code {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.15em;
  font-size: clamp(5rem, 18vw, 10rem);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.04em;
  background: linear-gradient(135deg, rgb(var(--corp)), rgb(139 92 246));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  user-select: none;
}

.error-code-mid {
  display: grid;
  place-items: center;
  width: 0.82em;
  height: 0.82em;
  border-radius: 9999px;
  color: #fff;
  background: linear-gradient(135deg, rgb(var(--corp)), rgb(139 92 246));
  box-shadow: 0 20px 45px -18px rgb(var(--corp) / 0.7);
  animation: error-float 4s ease-in-out infinite;
}

.error-code-mid.is-solo {
  width: 1.1em;
  height: 1.1em;
  font-size: 0.8em;
}

.error-code-mid i {
  font-size: 0.42em;
}

@keyframes error-float {
  0%,
  100% {
    transform: translateY(0) rotate(0deg);
  }
  50% {
    transform: translateY(-8px) rotate(12deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .error-code-mid {
    animation: none;
  }
}

.error-title {
  position: relative;
  margin: 1.75rem 0 0.75rem;
  font-size: clamp(1.6rem, 4vw, 2.25rem);
  font-weight: 700;
  @apply text-slate-900 dark:text-white;
}

.error-text {
  position: relative;
  max-width: 34rem;
  margin: 0 auto 2rem;
  font-size: 1.05rem;
  line-height: 1.6;
  @apply text-slate-500 dark:text-slate-400;
}

.error-actions {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.75rem;
}

.error-actions .btn {
  padding-left: 1.4rem;
  padding-right: 1.4rem;
}

.error-redirect {
  font-size: 1.5rem;
  color: rgb(var(--corp));
}

.error-details {
  position: relative;
  width: 100%;
  max-width: 34rem;
  margin-top: 2.25rem;
}

.error-details-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.88rem;
  @apply text-slate-400 hover:text-slate-600 dark:hover:text-slate-200;
}

.error-details-box {
  margin-top: 0.75rem;
  padding: 1rem 1.1rem;
  text-align: left;
  border-radius: 1rem;
  border: 1px solid var(--surface-border);
  background: var(--cell-tint);
}

.error-details-hint {
  margin-bottom: 0.75rem;
  font-size: 0.85rem;
  @apply text-slate-500 dark:text-slate-400;
}

.error-details-hint a {
  color: rgb(var(--corp));
}

.error-details-box dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.35rem 0.9rem;
  margin-bottom: 0.9rem;
  font-size: 0.82rem;
}

.error-details-box dt {
  @apply text-slate-400;
}

.error-details-box dd {
  margin: 0;
  word-break: break-all;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  @apply text-slate-700 dark:text-slate-200;
}

.error-copy {
  padding: 0.35rem 0.85rem;
  font-size: 0.85rem;
}

.error-details-enter-active,
.error-details-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.error-details-enter-from,
.error-details-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
