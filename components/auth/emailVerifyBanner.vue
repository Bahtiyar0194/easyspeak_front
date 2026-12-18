<template>
  <!-- Владелец школы / репетитор ещё не подтвердил e-mail -->
  <div v-if="visible" class="col-span-12">
    <div class="email-verify" role="status">
      <i class="pi pi-envelope email-verify__icon" aria-hidden="true"></i>
      <div class="email-verify__text">
        <b>{{ $t("pages.verify-email.banner_title") }}</b>
        <span>{{
          sent
            ? $t("pages.verify-email.banner_sent", { email: authUser.email })
            : $t("pages.verify-email.banner_text", { email: authUser.email })
        }}</span>
      </div>
      <button
        v-if="!sent"
        type="button"
        class="btn btn-sm email-verify__btn"
        :class="{ loading: pending }"
        :disabled="pending"
        @click="resend"
      >
        <i class="pi pi-send" aria-hidden="true"></i>
        {{ $t("pages.verify-email.resend") }}
      </button>
      <button
        type="button"
        class="email-verify__close"
        :title="$t('close')"
        :aria-label="$t('close')"
        @click="hide"
      >
        <i class="pi pi-times text-xs" aria-hidden="true"></i>
      </button>
    </div>
  </div>
</template>
<script setup>
import { useNotify } from "~/composables/useNotify";

const { t } = useI18n();
const notify = useNotify();
const { $axiosPlugin } = useNuxtApp();
const authUser = useSanctumUser();

// Скрытую плашку не показываем до конца сессии браузера
const HIDE_KEY = "email_verify_hidden";
const hidden = ref(true);
const pending = ref(false);
const sent = ref(false);

const visible = computed(
  () => !hidden.value && authUser.value?.email_verification_required === true,
);

onMounted(() => {
  hidden.value = sessionStorage.getItem(HIDE_KEY) === "1";
});

const hide = () => {
  hidden.value = true;
  sessionStorage.setItem(HIDE_KEY, "1");
};

const resend = async () => {
  if (pending.value) return;
  pending.value = true;
  try {
    const res = await $axiosPlugin.post("/auth/resend_verification");
    if (res.data?.verified) {
      // Уже подтвердили (например, в другой вкладке)
      authUser.value.email_verification_required = false;
      return;
    }
    sent.value = true;
  } catch (err) {
    notify(
      "danger",
      err.response?.status === 429
        ? t("pages.verify-email.too_often")
        : err.response?.data?.message || t("an_error_occurred"),
    );
  } finally {
    pending.value = false;
  }
};
</script>
<style scoped>
.email-verify {
  @apply relative flex flex-wrap items-center gap-3 rounded-xl border py-3 pl-4 pr-10
    border-amber-300 bg-amber-50 text-amber-900
    dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100;
}
.email-verify__icon {
  @apply text-xl text-amber-500 dark:text-amber-300;
}
.email-verify__text {
  @apply flex min-w-0 flex-1 flex-col text-sm;
  min-width: 14rem;
}
/* Кнопка в цвет плашки, а не фирменная */
.email-verify__btn {
  @apply border border-amber-400 bg-transparent text-amber-800 hover:bg-amber-100
    dark:border-amber-300/50 dark:text-amber-100 dark:hover:bg-amber-400/15;
}
.email-verify__btn.loading {
  --btn-spinner: theme("colors.amber.500");
}
.email-verify__close {
  @apply absolute right-3 top-3 opacity-60 hover:opacity-100;
}
</style>
