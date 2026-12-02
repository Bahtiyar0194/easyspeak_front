<template>
  <!-- Логотип в шапке кабинета: логотип школы, без него — значок и название.
       EasySpeak — только когда школы нет (или это школа самой платформы) -->
  <client-only>
    <div v-if="!schoolStore.schoolLoaded" class="school-logo-placeholder" aria-hidden="true"></div>

    <div v-else-if="showSchool && schoolStore.logoUrl" class="logo school-logo">
      <img class="logo-light" :src="schoolStore.logoUrl" :alt="schoolName" />
      <img class="logo-dark" :src="schoolStore.darkLogoUrl" :alt="schoolName" />
    </div>

    <div v-else-if="showSchool" class="school-logo-text">
      <span class="school-logo-mark" aria-hidden="true">{{ initials }}</span>
      <span class="school-logo-name title-font">{{ schoolName }}</span>
    </div>

    <div v-else class="logo">
      <img class="w-28 logo-light" src="~/public/images/logo-light.svg" alt="EasySpeak" />
      <img class="w-28 logo-dark" src="~/public/images/logo-dark.svg" alt="EasySpeak" />
    </div>
  </client-only>
</template>

<script setup>
import { decodeEntities } from "../../utils/decodeEntities";

const schoolStore = useSchoolStore();

const showSchool = computed(
  () => schoolStore.schoolData && !schoolStore.isAiSchoolDomain,
);

const schoolName = computed(() =>
  decodeEntities(schoolStore.schoolData?.school_name || ""),
);

// Две первые буквы названия: «English Club» → «EC», «Айдар» → «АЙ»
const initials = computed(() => {
  const words = schoolName.value.trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 1 ? words[0][0] + words[1][0] : (words[0] || "").slice(0, 2);
  return letters.toUpperCase();
});
</script>
