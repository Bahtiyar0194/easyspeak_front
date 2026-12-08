<template>
  <!-- Стопка аватарок с наложением и «+N» для остальных.
       users — первые участники (сервер присылает несколько), total — всего -->
  <!-- title — все участники через запятую; подсказки отдельных аватарок
       выключены (pointer-events в стилях), чтобы показывалась общая -->
  <span
    class="avatar-stack"
    :class="`is-${size}`"
    :title="title || undefined"
    :aria-label="$t('pages.groups.members_count') + ': ' + total"
    role="img"
  >
    <!-- Как аватарка учителя в той же строке: лицо, отступ и обводка -->
    <userAvatar
      v-for="user in shown"
      :key="user.user_id"
      :user="user"
      :padding="0.5"
      :className="faceClass"
    />
    <span v-if="rest > 0" class="avatar-stack-more">+{{ rest }}</span>
    <span v-if="!total" class="avatar-stack-empty">0</span>
  </span>
</template>

<script setup>
import userAvatar from "./userAvatar.vue";

const props = defineProps({
  users: { type: Array, default: () => [] },
  total: { type: Number, default: 0 },
  max: { type: Number, default: 3 },
  // sm — в таблице, xs — в карточке на телефоне
  size: { type: String, default: "sm" },
  // Подсказка при наведении (например, все участники через запятую)
  title: { type: String, default: "" },
});

// Те же размеры, что у аватарки учителя: в таблице и в карточке на телефоне
const faceClass = computed(() =>
  props.size === "xs" ? "w-5 h-5 text-[8px]" : "w-6 h-6 text-[9px]",
);

const shown = computed(() => props.users.slice(0, props.max));
const rest = computed(() => Math.max(0, props.total - shown.value.length));
</script>
