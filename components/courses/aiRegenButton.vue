<template>
  <!-- «Другой вариант» блока плана урока с ИИ: кнопка и окошко с пожеланием -->
  <div class="ai-regen" @keydown.esc.stop="open = false">
    <button
      type="button"
      class="btn btn-sm btn-light"
      :disabled="disabled"
      :aria-expanded="open"
      :title="$t('pages.ai_lesson.regen.title')"
      @click="toggle()"
    >
      <i class="bi bi-stars" aria-hidden="true"></i>
      <span class="max-sm:sr-only">{{ $t("pages.ai_lesson.regen.button") }}</span>
    </button>

    <form v-if="open" class="ai-regen-pop" @submit.prevent="run()">
      <label class="text-xs text-inactive" :for="inputId">{{ $t("pages.ai_lesson.regen.wish") }}</label>
      <input
        :id="inputId"
        ref="inputRef"
        v-model="wish"
        type="text"
        maxlength="300"
        :placeholder="placeholder || $t('pages.ai_lesson.regen.wish_placeholder')"
      />
      <div class="flex justify-end gap-2">
        <button type="button" class="btn btn-sm btn-light" @click="open = false">{{ $t("cancel") }}</button>
        <button type="submit" class="btn btn-sm btn-primary">
          <i class="bi bi-stars" aria-hidden="true"></i>{{ $t("pages.ai_lesson.regen.run") }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
const props = defineProps({
  disabled: { type: Boolean, default: false },
  placeholder: { type: String, default: "" },
});
const emit = defineEmits(["run"]);

const open = ref(false);
const wish = ref("");
const inputRef = ref(null);
const inputId = `ai-regen-${Math.random().toString(36).slice(2, 9)}`;

const toggle = async () => {
  open.value = !open.value;
  if (open.value) {
    await nextTick();
    inputRef.value?.focus();
  }
};

const run = () => {
  emit("run", wish.value.trim());
  open.value = false;
  wish.value = "";
};
</script>
