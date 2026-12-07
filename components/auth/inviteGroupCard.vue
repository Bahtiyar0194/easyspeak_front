<template>
  <!-- Куда приглашают: школа, группа, курс и уровень, учитель -->
  <div class="invite-group-card">
    <div class="invite-group-icon" aria-hidden="true">
      <i class="pi pi-users"></i>
    </div>
    <div class="min-w-0 flex flex-col gap-1">
      <p class="mb-0 text-xs text-inactive">
        {{ $t("pages.invite.you_join") }}
        <template v-if="info.school_name">· {{ decodeEntities(info.school_name) }}</template>
      </p>
      <p class="mb-0 font-semibold text-lg leading-tight">{{ info.group_name }}</p>
      <p v-if="course" class="mb-0 text-sm text-inactive">{{ course }}</p>
      <div v-if="info.mentor" class="flex items-center gap-2 mt-1 text-sm">
        <span class="text-inactive">{{ $t("mentor") }}:</span>
        <userTag :user="info.mentor" class="w-fit" />
      </div>
    </div>
  </div>
</template>

<script setup>
import userTag from "../ui/userTag.vue";
import { decodeEntities } from "../../utils/decodeEntities";

const props = defineProps({
  info: { type: Object, required: true },
});

const course = computed(() =>
  [props.info.course_name, props.info.level_name].filter(Boolean).join(" · "),
);
</script>

<style scoped>
.invite-group-card {
  @apply flex items-start gap-3 rounded-xl p-4 border;
  border-color: rgb(var(--corp) / 0.25);
  background-color: rgb(var(--corp) / 0.07);
}

.invite-group-icon {
  @apply w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-corp text-white text-lg;
}
</style>
