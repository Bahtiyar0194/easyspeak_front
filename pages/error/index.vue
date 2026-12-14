<template>
  <errorState
    :status="status"
    :message="message"
    :url="url"
    :path="from"
    mode="redirect"
  />
</template>
<script setup>
import errorState from "~/components/ui/errorState.vue";

// Сюда ведут ошибки API со всего сайта:
// router.push({ path: "/error", query: { status, message, url } })
definePageMeta({
  layout: "error",
});

const route = useRoute();
const router = useRouter();
const { t } = useI18n();

const status = computed(() => Number(route.query.status) || null);
const message = computed(() => String(route.query.message || ""));
const url = computed(() => String(route.query.url || ""));
// Страница, с которой пришли (для подробностей и кнопки «В кабинет»)
const from = computed(() => String(router.options.history.state?.back || "").split("?")[0]);

const TITLES = {
  404: "errors.page.not_found_title",
  403: "errors.page.forbidden_title",
  401: "errors.page.unauthorized_title",
};
useHead({
  title: () =>
    t(
      !status.value
        ? "errors.page.network_title"
        : TITLES[status.value] || (status.value >= 500 ? "errors.page.server_title" : "errors.page.bad_request_title"),
    ),
  meta: [{ name: "robots", content: "noindex, nofollow", key: "robots" }],
});

onMounted(() => {
  // Сессия истекла — на вход (как раньше), страница пока показывает «Нужно войти»
  if (status.value === 401) {
    setTimeout(() => (window.location.href = "/auth/login"), 1200);
  }
});
</script>
