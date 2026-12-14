<template>
  <content />
</template>
<script setup>
import content from "../components/privacy-policy/content.vue";
const { t } = useI18n();

usePageSeo({
  title: () => t("pages.privacy-policy.title"),
  description: () => t("pages.home.description"),
});
</script>
