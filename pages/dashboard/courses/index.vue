<template>
  <!-- Шапка: заголовок + число курсов -->
  <div class="col-span-12">
    <div class="page-head">
      <h2 class="page-title">
        {{ $t("pages.courses.title") }}
        <span v-if="!pending && courses.length" class="db-count">{{
          courses.length
        }}</span>
      </h2>
      <roleProvider :roles="[1, 2, 7]" :redirect="false">
        <button
          type="button"
          class="btn btn-primary"
          data-tour="create-course"
          @click="createModalIsVisible = true"
        >
          <i class="pi pi-plus" aria-hidden="true"></i>
          {{ $t("pages.courses.manage.create") }}
        </button>
      </roleProvider>
    </div>

    <!-- Суперадмину: курсы EasySpeak и курсы школ -->
    <div
      v-if="isSuperAdmin && hasSchoolCourses"
      class="type-chips mt-3"
      role="group"
      :aria-label="$t('owner.filter')"
    >
      <button
        v-for="option in ownerOptions"
        :key="String(option.value)"
        type="button"
        class="type-chip"
        :class="{ active: ownerFilterValue === option.value }"
        :aria-pressed="ownerFilterValue === option.value"
        @click="ownerFilterValue = option.value"
      >
        <i v-if="option.icon" :class="option.icon" aria-hidden="true"></i>
        {{ option.label }}
        <span class="chip-count">{{ option.count }}</span>
      </button>
    </div>
  </div>

  <!-- Загрузка: скелетоны карточек -->
  <template v-if="pending">
    <div v-for="i in 4" :key="'sk' + i" class="col-span-12 sm:col-span-6 lg:col-span-4 xl:col-span-3">
      <div class="skeleton aspect-[3/2] w-full !rounded-2xl"></div>
    </div>
  </template>

  <template v-else-if="visibleCourses.length">
    <div
      v-for="course in visibleCourses"
      :key="course.course_id || course.course_name_slug"
      class="col-span-12 sm:col-span-6 lg:col-span-4 xl:col-span-3"
    >
      <nuxt-link
        class="block rounded-2xl"
        :to="localePath('/dashboard/courses/' + course.course_name_slug)"
      >
        <courseCard :course="course" />
      </nuxt-link>
    </div>
  </template>

  <div v-else class="col-span-12">
    <emptyState :text="$t('pages.courses.no_courses')" icon="bi bi-journal-x" />
  </div>

  <roleProvider :roles="[1, 2, 7]" :redirect="false">
    <courseFormModal
      :show="createModalIsVisible"
      :onClose="() => (createModalIsVisible = false)"
      :onSaved="onCourseCreated"
    />
  </roleProvider>
</template>
<script setup>
import { useRouter } from "nuxt/app";
import courseCard from "../../../components/courses/courseCard.vue";
import emptyState from "../../../components/ui/emptyState.vue";
import roleProvider from "../../../components/ui/roleProvider.vue";
import courseFormModal from "../../../components/courses/courseFormModal.vue";

const { t } = useI18n();
const router = useRouter();
const { $axiosPlugin } = useNuxtApp();
const pending = ref(true);
const courses = ref([]);
const localePath = useLocalePath();
const createModalIsVisible = ref(false);

// Фильтр суперадмина: null — все, platform — EasySpeak, schools — курсы школ
const authUser = useSanctumUser();
const isSuperAdmin = computed(() => Number(authUser.value?.current_role_id) === 1);
const ownerFilterValue = ref(null);
const schoolCourses = computed(() => courses.value.filter((c) => c.school_id));
const hasSchoolCourses = computed(() => schoolCourses.value.length > 0);
const ownerOptions = computed(() => [
  { value: null, label: t("owner.all"), count: courses.value.length },
  {
    value: "platform",
    label: t("owner.platform"),
    icon: "pi pi-globe",
    count: courses.value.length - schoolCourses.value.length,
  },
  {
    value: "schools",
    label: t("owner.schools"),
    icon: "pi pi-building-columns",
    count: schoolCourses.value.length,
  },
]);
const visibleCourses = computed(() => {
  if (ownerFilterValue.value === "platform") return courses.value.filter((c) => !c.school_id);
  if (ownerFilterValue.value === "schools") return schoolCourses.value;
  return courses.value;
});

// Новый курс пуст — сразу на его страницу, добавлять уровни
const onCourseCreated = (data) => {
  router.push(localePath("/dashboard/courses/" + data.course_name_slug));
};

useHead({
  title: t("pages.courses.title"),
  meta: [{ name: "description", content: "Courses" }],
});

definePageMeta({
  layout: "dashboard",
  middleware: ["sanctum:auth"],
});

const getCourses = async () => {
  pending.value = true;

  await $axiosPlugin
    .get("courses/get")
    .then((response) => {
      courses.value = response.data;
      pending.value = false;
    })
    .catch((err) => {
      if (err.response) {
        router.push({
          path: "/error",
          query: {
            status: err.response.status,
            message: err.response.data.message,
            url: err.request.responseURL,
          },
        });
      } else {
        router.push("/error");
      }
    });
};

onMounted(() => {
  getCourses();
});
</script>
