<template>
  <!-- Чья это страница входа: логотип или значок и название школы -->
  <div class="school-badge">
    <div class="school-badge-mark" :class="{ 'has-logo': lightLogo }" aria-hidden="true">
      <template v-if="lightLogo">
        <img class="logo-light" :src="lightLogo" alt="" />
        <img class="logo-dark" :src="darkLogo || lightLogo" alt="" />
      </template>
      <i
        v-else
        :class="isTutor ? 'pi pi-user' : 'pi pi-building-columns'"
      ></i>
    </div>
    <div class="min-w-0">
      <p class="school-badge-caption">
        {{ $t(isTutor ? "pages.register.types.tutor.title" : "pages.register.types.school.title") }}
      </p>
      <p class="school-badge-name">{{ decodeEntities(school.school_name) }}</p>
    </div>
  </div>
</template>

<script setup>
import { decodeEntities } from "../../utils/decodeEntities";

const props = defineProps({
  school: { type: Object, required: true },
});

const config = useRuntimeConfig();

const isTutor = computed(() => Number(props.school.is_tutor) === 1);

const logoUrl = (file, variable) =>
  file ? `${config.public.apiBase}/school/get_logo/${file}/${variable}` : null;

const lightLogo = computed(() => logoUrl(props.school.light_theme_logo, "light_logo"));
const darkLogo = computed(() => logoUrl(props.school.dark_theme_logo, "dark_logo"));
</script>
