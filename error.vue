<template>
  <!-- Ошибки Nuxt (нет страницы, сбой при отрисовке) — в оформлении сайта:
       шапка и подвал публичных страниц -->
  <NuxtLayout name="default">
    <div class="px-4 error-page-wrap">
      <errorState
        :status="error?.statusCode || 500"
        :message="isDev && status !== 404 ? error?.message : ''"
        :path="route.path"
        mode="page"
        :leave="leave"
      />
    </div>
  </NuxtLayout>
</template>

<script setup>
import errorState from "~/components/ui/errorState.vue";

const props = defineProps({
  error: { type: Object, default: null },
});

const route = useRoute();
const { t } = useI18n();
const isDev = import.meta.dev;

const status = computed(() => Number(props.error?.statusCode) || 500);
const leave = (to) => clearError({ redirect: to });

useHead({
  title: () => (status.value === 404 ? t("errors.page.not_found_title") : t("errors.page.server_title")),
});
</script>

<style scoped>
.error-page-wrap {
  display: flex;
  align-items: center;
  min-height: calc(100vh - 72px - 4rem);
}
</style>
