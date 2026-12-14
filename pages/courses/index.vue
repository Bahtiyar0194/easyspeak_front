<template>
  <div class="custom-grid">
    <loader v-if="pending" :className="'full-overlay'" :showPendingText="true" />
    <div class="col-span-12">
      <h1 class="text-4xl">{{ $t("pages.courses.title") }}</h1>
    </div>
    <div
      v-for="(course, courseIndex) in courses"
      :key="courseIndex"
      class="col-span-12 lg:col-span-6"
    >
      <nuxt-link :to="publicPath('/courses/' + course.course_name_slug)">
        <courseCard :course="course" />
      </nuxt-link>
    </div>
  </div>
</template>

<script setup>
import loader from "../../components/ui/loader.vue";
import { useRouter } from "nuxt/app";
import courseCard from "../../components/courses/courseCard.vue";

const router = useRouter();
const api = useServerApi();
const publicPath = usePublicPath();
const { t } = useI18n();

// Курсы грузятся на сервере — поисковик видит их в HTML
const { data, pending, error } = await useAsyncData("public-courses", () => api("courses/get"));
const courses = computed(() => data.value || []);

usePageSeo({
  title: () => t("pages.courses.title"),
  description: () => t("pages.courses.seo_description"),
});

// Как раньше: ошибка API — на страницу ошибки (в браузере)
onMounted(() => {
  if (error.value) {
    router.push({
      path: "/error",
      query: { status: error.value.statusCode, message: error.value.data?.message },
    });
  }
});
</script>
