<template>
  <countdownTaskTimer v-if="props.showTaskTimer" />
  <scrollFadeContainer
    v-if="props.showMaterialsBeforeTask"
    :maxHeight="500"
    :fadeSize="60"
  >
    <div class="custom-grid">
      <materialsList :materials="props.materials" />
      <div class="col-span-12">
        <div class="btn-wrap justify-end">
          <button type="button" class="btn btn-light" @click="props.startTask()">
            <i class="pi pi-arrow-right"></i>
            {{ $t("pages.tasks.start_the_task") }}
          </button>
        </div>
      </div>
    </div>
  </scrollFadeContainer>

  <div v-else class="custom-grid">
    <div v-if="props.isFinished === false" class="col-span-12">
      <div class="custom-grid">
        <div class="col-span-12">
          <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p class="mb-0 text-corp font-medium">{{ props.task.task_name }}</p>
            <!-- Перевод не на языке сайта (курс того же языка, что и сайт) -->
            <p v-if="otherTranslationLang" class="mb-0 text-inactive text-sm flex items-center gap-1.5">
              <i class="pi pi-language" aria-hidden="true"></i>
              {{ $t("pages.tasks.translate.learner_label", { lang: $t("pages.tasks.translate.langs." + props.translationLang) }) }}
            </p>
          </div>
        </div>

        <textViewer
          v-if="props.task.task_example"
          :htmlData="props.task.task_example"
          :title="$t('pages.tasks.task_options.task_example')"
          :className="'bg-inactive border-inactive p-3 rounded-xl'"
        />

        <div class="col-span-12">
          <div class="custom-grid">
            <div
              v-if="
                props.materials.length > 0 &&
                (props.showMaterialsOption == 'during_a_task' ||
                  props.showMaterialsOption == 'use_both')
              "
              class="col-span-12 lg:col-span-6"
            >
              <scrollFadeContainer :maxHeight="400" :fadeSize="60">
                <div class="custom-grid">
                  <materialsList :materials="props.materials" />
                </div>
              </scrollFadeContainer>
            </div>
            <div
              :class="
                props.materials.length > 0 &&
                (props.showMaterialsOption == 'during_a_task' ||
                  props.showMaterialsOption == 'use_both')
                  ? 'col-span-12 lg:col-span-6'
                  : 'col-span-12'
              "
            >
              <div class="custom-grid">
                <div class="col-span-12">
                  <progressBar :progressPercentage="props.progressPercentage" />
                </div>

                <!--Слот для задания-->
                <slot name="task_content" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!--Слот для результата задания-->
    <div v-else class="col-span-12">
      <div v-if="showTaskResult && props.taskResult" class="custom-grid">
        <div class="col-span-12">
          <taskResultChart :taskResult="props.taskResult">
            <template
              v-slot:footer_content
              v-if="props.taskResult.completed === true"
            >
              <div class="col-span-12">
                <div class="btn-wrap justify-end">
                  <!-- Только если после этого задания есть ещё задания -->
                  <button type="button"
                    v-if="
                      props.lessonType === 'file_test' &&
                      completedTasksCount < tasks.length &&
                      tasks[props.task.taskIndex + 1]
                    "
                    class="btn btn-primary"
                    @click="openTask(tasks[props.task.taskIndex + 1])"
                  >
                    <i class="pi pi-arrow-right"></i>
                    {{ $t("pages.tasks.next_task") }}
                  </button>

                  <!-- Последнее задание, но раньше по списку есть пропущенные -->
                  <button type="button"
                    v-if="
                      props.lessonType === 'file_test' &&
                      completedTasksCount < tasks.length &&
                      !tasks[props.task.taskIndex + 1] &&
                      firstSkippedTask
                    "
                    class="btn btn-primary"
                    @click="openTask(firstSkippedTask)"
                  >
                    <i class="pi pi-replay"></i>
                    {{ $t("pages.tasks.to_skipped_task") }}
                  </button>

                  <button type="button"
                    v-if="
                      props.lessonType === 'file_test' &&
                      completedTasksCount === tasks.length
                    "
                    class="btn btn-primary"
                    @click="closeModal()"
                  >
                    <i class="pi pi-flag"></i>
                    {{ $t("pages.tasks.finish_the_test") }}
                  </button>

                  <button type="button"
                    v-if="props.lessonType !== 'file_test'"
                    class="btn btn-primary"
                    @click="openTask(props.task)"
                  >
                    <i class="pi pi-replay"></i>
                    {{ $t("pages.tasks.try_again") }}
                  </button>
                </div>
              </div>
            </template>
          </taskResultChart>
        </div>
      </div>
      <div v-else class="custom-grid">
        <slot name="task_result_content" />
        <div class="col-span-12">
          <div class="btn-wrap justify-end">
            <button type="button"
              class="btn btn-primary"
              @click="showTaskResult = true"
            >
              <i class="pi pi-chart-bar"></i>
              {{ $t("pages.tasks.show_task_result") }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { inject } from "vue";
import { startConfetti, stopConfetti } from "../../../../utils/confetti";
import textViewer from "../../../ui/textViewer.vue";
import countdownTaskTimer from "../../../ui/countdownTaskTimer.vue";
import materialsList from "../materialsList.vue";
import progressBar from "../../../ui/progressBar.vue";
import taskResultChart from "./taskResultChart.vue";
import scrollFadeContainer from "../../../ui/scrollFadeContainer.vue";

const changeModalSize = inject("changeModalSize");
const showTaskResult = ref(false);

const props = defineProps({
  task: {
    type: Object,
    required: true,
  },
  lessonType: {
    type: String,
    required: true,
  },
  showTaskTimer: {
    type: Boolean,
    required: true,
  },
  showMaterialsOption: {
    required: false,
  },
  showMaterialsBeforeTask: {
    type: Boolean,
    required: true,
  },
  materials: {
    type: Object,
    required: false,
  },
  startTask: {
    type: Function,
    required: true,
  },
  isFinished: {
    type: Boolean,
    required: true,
    default: false,
  },
  progressPercentage: {
    type: Number,
    required: true,
  },
  reStudyItems: {
    type: Object,
    required: false,
  },

  taskResult: {
    type: Object,
    required: false,
  },
  // Язык перевода слов и фраз (translation_lang из ответа сервера)
  translationLang: {
    type: String,
    required: false,
    default: "",
  },
});

const { locale } = useI18n();
const otherTranslationLang = computed(
  () => !!props.translationLang && props.translationLang !== locale.value,
);

const tasks = inject("tasks");
const completedTasksCount = inject("completedTasksCount");
const openTask = inject("openTask");
const closeModal = inject("closeModal");

// Первое пропущенное задание теста (без отправленных ответов), кроме текущего:
// список может ещё не обновиться после только что выполненного задания
const firstSkippedTask = computed(
  () =>
    (unref(tasks) || []).find(
      (item) =>
        item.task_id !== props.task?.task_id && !item.task_result?.answers,
    ) || null,
);

const showConfetti = (items) => {
  if (items && items.length === 0) {
    startConfetti("confetti-canvas");
  }
};

watch(
  () => props.isFinished,
  (value) => {
    if (value === true) {
      changeModalSize("modal-2xl");
      showConfetti(props.reStudyItems);
    }
  },
);

onBeforeUnmount(() => {
  stopConfetti();
});
</script>
