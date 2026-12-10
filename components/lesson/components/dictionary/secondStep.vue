<template>
  <div class="custom-grid">
    <div class="col-span-12">
      <div class="form-group-border active">
        <i class="bi bi-alphabet"></i>
        <input name="category_slug" type="text" placeholder=" " />
        <label :class="{ 'label-error': errors.category_slug }">
          {{
            errors.category_slug
              ? errors.category_slug[0]
              : $t("pages.dictionary.category_slug")
          }}
        </label>
      </div>
    </div>
    <!-- Название категории — на языках перевода курса -->
    <div v-for="code in langs" :key="code" class="col-span-12">
      <div class="form-group-border active">
        <i class="bi bi-alphabet"></i>
        <input :name="'category_name_' + code" type="text" placeholder=" " />
        <label :class="{ 'label-error': errors['category_name_' + code] }">
          {{
            errors["category_name_" + code]
              ? errors["category_name_" + code][0]
              : $t("pages.dictionary.translate.category", { lang: $t("content_lang." + code) })
          }}
        </label>
      </div>
    </div>
  </div>
</template>
<script setup>
const props = defineProps({
  errors: {
    type: Object,
    required: true,
  },
});

const { errors } = toRefs(props);
const lessonRoute = useRoute();
const langs = useCourseLangs(() => ({ lessonId: lessonRoute.params.lesson || null }));
</script>
