<template>
  <!-- Фильтр по владельцу: все / EasySpeak / своей школы. Только для школ:
       у суперадмина в библиотеке — только ресурсы платформы -->
  <div v-if="visible" class="type-chips" role="group" :aria-label="$t('owner.filter')">
    <button
      v-for="option in options"
      :key="String(option.value)"
      type="button"
      class="type-chip"
      :class="{ active: props.modelValue === option.value }"
      :aria-pressed="props.modelValue === option.value"
      @click="select(option.value)"
    >
      <i v-if="option.icon" :class="option.icon" aria-hidden="true"></i>
      {{ option.label }}
    </button>
  </div>
</template>

<script setup>
const { t } = useI18n();
const authUser = useSanctumUser();

const props = defineProps({
  modelValue: { type: String, default: null },
});
const emit = defineEmits(["update:modelValue", "change"]);

const visible = computed(() => Number(authUser.value?.current_role_id) !== 1);

const options = computed(() => [
  { value: null, label: t("owner.all") },
  { value: "platform", label: t("owner.platform"), icon: "pi pi-globe" },
  { value: "own", label: t("owner.own"), icon: "pi pi-building-columns" },
]);

const select = (value) => {
  if (props.modelValue === value) return;
  emit("update:modelValue", value);
  emit("change", value);
};
</script>
