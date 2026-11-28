<template>
  <!-- Скопировать урок (в раздел) или задание (в урок) своего курса.
       Файлы, слова и фразы не дублируются — копия ссылается на те же -->
  <modal
    :show="props.show"
    :onClose="close"
    :className="'modal-lg'"
    :showLoader="loading || copying"
    :closeOnClickSelf="false"
  >
    <template v-slot:header_content>
      <h4>
        {{ isTask ? $t("pages.courses.copy.task_title") : $t("pages.courses.copy.lesson_title") }}
      </h4>
    </template>
    <template v-slot:body_content>
      <div class="mt-2 flex flex-col gap-4">
        <p v-if="props.sourceName" class="mb-0 text-sm">
          <span class="text-inactive">
            {{ isTask ? $t("pages.courses.copy.task") : $t("pages.courses.copy.lesson") }}:
          </span>
          <b>{{ props.sourceName }}</b>
        </p>

        <!-- Своих курсов нет — сначала создать -->
        <div v-if="!loading && !courses.length" class="flex flex-col gap-3">
          <p class="mb-0 text-sm text-inactive">{{ $t("pages.courses.copy.no_targets") }}</p>
          <nuxt-link class="btn btn-primary self-start" :to="localePath('/dashboard/courses')" @click="close">
            <i class="pi pi-plus" aria-hidden="true"></i>
            {{ $t("pages.courses.manage.create") }}
          </nuxt-link>
        </div>

        <template v-else-if="courses.length">
          <div class="form-group-border select active label-active">
            <i class="pi pi-book"></i>
            <select v-model="courseId" @change="levelId = sectionId = lessonId = ''">
              <option disabled value="">{{ $t("pages.courses.choose_a_course") }}</option>
              <option v-for="course in courses" :key="course.course_id" :value="course.course_id">
                {{ course.course_name }}
              </option>
            </select>
            <label>{{ $t("pages.courses.course") }}</label>
          </div>

          <div class="form-group-border select active label-active">
            <i class="pi pi-bookmark"></i>
            <select v-model="levelId" :disabled="!levels.length" @change="sectionId = lessonId = ''">
              <option disabled value="">
                {{ courseId && !levels.length ? $t("pages.courses.copy.no_levels") : $t("pages.courses.copy.choose_level") }}
              </option>
              <option v-for="level in levels" :key="level.level_id" :value="level.level_id">
                {{ level.level_name }}
              </option>
            </select>
            <label>{{ $t("pages.courses.copy.level") }}</label>
          </div>

          <div class="form-group-border select active label-active">
            <i class="pi pi-folder"></i>
            <select v-model="sectionId" :disabled="!sections.length" @change="lessonId = ''">
              <option disabled value="">
                {{ levelId && !sections.length ? $t("pages.courses.copy.no_sections") : $t("pages.courses.choose_a_course_section") }}
              </option>
              <option v-for="section in sections" :key="section.section_id" :value="section.section_id">
                {{ section.section_name }}
              </option>
            </select>
            <label>{{ $t("pages.courses.course_section") }}</label>
          </div>

          <div v-if="isTask" class="form-group-border select active label-active">
            <i class="pi pi-file"></i>
            <select v-model="lessonId" :disabled="!lessons.length">
              <option disabled value="">
                {{ sectionId && !lessons.length ? $t("pages.courses.copy.no_lessons") : $t("pages.courses.copy.choose_lesson") }}
              </option>
              <option v-for="lesson in lessons" :key="lesson.lesson_id" :value="lesson.lesson_id">
                {{ lesson.lesson_name }}
              </option>
            </select>
            <label>{{ $t("pages.courses.copy.lesson") }}</label>
          </div>

          <p class="mb-0 text-xs text-inactive">
            <i class="pi pi-info-circle" aria-hidden="true"></i>
            {{ isTask ? $t("pages.courses.copy.task_hint") : $t("pages.courses.copy.lesson_hint") }}
          </p>

          <button
            type="button"
            class="btn btn-primary self-start"
            :class="{ loading: copying }"
            :disabled="!canSubmit || copying"
            @click="submit"
          >
            <i class="pi pi-copy" aria-hidden="true"></i>
            {{ $t("pages.courses.copy.submit") }}
          </button>
        </template>
      </div>
    </template>
  </modal>
</template>

<script setup>
import modal from "../ui/modal.vue";
import { useRouter } from "nuxt/app";
import { useNotify } from "~/composables/useNotify";

const props = defineProps({
  show: { type: Boolean, required: true },
  // "lesson" — копировать урок в раздел, "task" — задание в урок
  mode: { type: String, required: true },
  sourceId: { type: [Number, String], required: true },
  sourceName: { type: String, required: false, default: "" },
  onClose: { type: Function, required: true },
});

const { t } = useI18n();
const notify = useNotify();
const router = useRouter();
const localePath = useLocalePath();
const { $axiosPlugin } = useNuxtApp();

const isTask = computed(() => props.mode === "task");

const loading = ref(false);
const copying = ref(false);
const courses = ref([]);
const courseId = ref("");
const levelId = ref("");
const sectionId = ref("");
const lessonId = ref("");

const levels = computed(() => courses.value.find((c) => c.course_id === courseId.value)?.levels || []);
const sections = computed(() => levels.value.find((l) => l.level_id === levelId.value)?.sections || []);
const lessons = computed(() => sections.value.find((s) => s.section_id === sectionId.value)?.lessons || []);

const canSubmit = computed(() => (isTask.value ? !!lessonId.value : !!sectionId.value));

const load = async () => {
  loading.value = true;
  courseId.value = levelId.value = sectionId.value = lessonId.value = "";
  try {
    const response = await $axiosPlugin.get("courses/copy/targets", { params: { for: props.mode } });
    courses.value = response.data.courses || [];
    // Один свой курс — сразу выбран
    if (courses.value.length === 1) courseId.value = courses.value[0].course_id;
  } catch (e) {
    courses.value = [];
    notify("danger", t("pages.courses.copy.failed"));
  } finally {
    loading.value = false;
  }
};

watch(
  () => props.show,
  (visible) => {
    if (visible) load();
  },
  { immediate: true },
);

const lessonUrl = (d) =>
  localePath(`/dashboard/courses/${d.course_slug}/${d.level_slug}/${d.section_id}/${d.lesson_id}`);

const submit = async () => {
  if (!canSubmit.value || copying.value) return;
  copying.value = true;

  const url = isTask.value
    ? `courses/copy/task/${props.sourceId}`
    : `courses/copy/lesson/${props.sourceId}`;
  const body = isTask.value ? { target_lesson_id: lessonId.value } : { target_section_id: sectionId.value };

  try {
    const response = await $axiosPlugin.post(url, body);
    const target = lessonUrl(response.data);
    notify("success", isTask.value ? t("pages.courses.copy.task_done") : t("pages.courses.copy.lesson_done"), {
      onClick: () => router.push(target),
    });
    copying.value = false;
    close();
  } catch (err) {
    copying.value = false;
    notify("danger", err.response?.status === 403 ? t("pages.courses.copy.forbidden") : t("pages.courses.copy.failed"));
  }
};

const close = () => {
  if (copying.value) return;
  props.onClose();
};
</script>
