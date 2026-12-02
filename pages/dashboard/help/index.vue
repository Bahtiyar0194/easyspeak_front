<template>
  <div class="col-span-12">
    <div class="page-head">
      <div class="min-w-0">
        <h2 class="page-title">{{ $t("pages.help.title") }}</h2>
        <p class="mb-0 text-inactive">{{ $t("pages.help.subtitle") }}</p>
      </div>
    </div>
  </div>

  <template v-for="section in sections" :key="section.key">
    <div class="col-span-12">
      <h3 class="db-section-title">
        <i :class="section.icon" class="text-corp" aria-hidden="true"></i>
        {{ $t(`pages.help.sections.${section.key}`) }}
      </h3>
    </div>

    <div
      v-for="guide in section.guides"
      :key="guide.tour"
      class="col-span-12 md:col-span-6 xl:col-span-4"
    >
      <!-- Инструкция: переход на нужную страницу и подсказки, куда нажимать -->
      <button type="button" class="help-guide" @click="startTour(guide.tour)">
        <span class="help-guide-icon" aria-hidden="true">
          <i :class="guide.icon"></i>
        </span>
        <span class="flex-1 min-w-0 flex flex-col gap-1">
          <b class="help-guide-title">{{ $t(`pages.help.guides.${guide.tour}.title`) }}</b>
          <span class="help-guide-text">{{ $t(`pages.help.guides.${guide.tour}.text`) }}</span>
          <span class="help-guide-foot">
            <span v-if="doneTours.includes(guide.tour)" class="help-guide-done">
              <i class="pi pi-check-circle" aria-hidden="true"></i>
              {{ $t("pages.help.passed") }}
            </span>
            <span class="help-guide-start">
              {{ doneTours.includes(guide.tour) ? $t("pages.help.again") : $t("pages.help.start") }}
              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
            </span>
          </span>
        </span>
      </button>
    </div>
  </template>

  <div v-if="!sections.length" class="col-span-12">
    <emptyState :text="$t('pages.help.empty')" icon="pi pi-question-circle" />
  </div>
</template>

<script setup>
import emptyState from "../../../components/ui/emptyState.vue";
import { HELP_SECTIONS, useOnboarding } from "~/composables/useOnboarding";

const { t } = useI18n();
const authUser = useSanctumUser();
const { doneTours, load, startTour } = useOnboarding();

useHead({
  title: t("pages.help.title"),
  meta: [{ name: "description", content: t("pages.help.subtitle") }],
});

definePageMeta({
  layout: "dashboard",
  middleware: ["sanctum:auth"],
});

// Инструкции, доступные текущей роли; пустые разделы не показываем
const sections = computed(() => {
  const role = Number(authUser.value?.current_role_id);
  return HELP_SECTIONS.map((section) => ({
    ...section,
    guides: section.guides.filter((g) => g.roles.includes(role)),
  })).filter((section) => section.guides.length);
});

onMounted(() => {
  load();
});
</script>
