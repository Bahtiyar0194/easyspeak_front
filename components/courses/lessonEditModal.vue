<template>
  <!-- Правка урока: название, описание, тип, черновик, видимость.
       Удалить — только владелец школы (суперадмин — курсы платформы).
       Сервер: courses/update_lesson, courses/delete_lesson -->
  <modal
    :show="show"
    :onClose="() => close()"
    :className="'modal-xl'"
    :showLoader="saving || deleting"
    :closeOnClickSelf="false"
  >
    <template v-slot:header_content>
      <h4>{{ $t("pages.lesson_edit.title") }}</h4>
    </template>

    <template v-slot:body_content>
      <form v-if="form" class="mt-2 flex flex-col gap-4" @submit.prevent="save()">
        <div class="custom-grid">
          <div class="col-span-12">
            <div class="form-group-border active label-active">
              <i class="pi pi-book"></i>
              <input v-model="form.lesson_name" type="text" maxlength="100" placeholder=" " />
              <label :class="{ 'label-error': errors.lesson_name }">
                {{ errors.lesson_name ? errors.lesson_name[0] : $t("pages.lessons.lesson_name") }}
              </label>
            </div>
          </div>

          <div class="col-span-12">
            <div class="form-group-border active label-active">
              <i class="pi pi-book"></i>
              <textarea v-model="form.lesson_description" maxlength="100" placeholder=" "></textarea>
              <label :class="{ 'label-error': errors.lesson_description }">
                {{ errors.lesson_description ? errors.lesson_description[0] : $t("pages.lessons.lesson_description") }}
              </label>
            </div>
          </div>

          <div class="col-span-12">
            <div class="form-group-border select active label-active">
              <i class="pi pi-book"></i>
              <select v-model="form.lesson_type_id">
                <option v-for="item in lessonTypes" :key="item.lesson_type_id" :value="item.lesson_type_id">
                  {{ item.lesson_type_name }}
                </option>
              </select>
              <label :class="{ 'label-error': errors.lesson_type_id }">
                {{ errors.lesson_type_id ? errors.lesson_type_id[0] : $t("pages.lessons.lesson_type") }}
              </label>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-3">
          <div class="flex flex-col gap-1">
            <label class="custom-radio-checkbox">
              <input v-model="form.is_draft" type="checkbox" />
              <span>{{ $t("pages.lesson_edit.is_draft") }}</span>
            </label>
            <p class="mb-0 text-xs text-inactive">{{ $t("pages.lesson_edit.is_draft_hint") }}</p>
          </div>
          <div class="flex flex-col gap-1">
            <label class="custom-radio-checkbox">
              <input v-model="form.is_hidden" type="checkbox" />
              <span>{{ $t("pages.lesson_edit.is_hidden") }}</span>
            </label>
            <p class="mb-0 text-xs text-inactive">{{ $t("pages.lesson_edit.is_hidden_hint") }}</p>
          </div>
        </div>

        <!-- Видимость меняется — готовое расписание групп пересчитается -->
        <div v-if="scheduleNote" class="db-notice draft-notice" role="status">
          <div class="db-notice-icon" aria-hidden="true"><i class="pi pi-calendar"></i></div>
          <p class="mb-0 flex-1 text-sm">{{ scheduleNote }}</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button class="btn btn-primary" :class="{ loading: saving }" :disabled="saving || deleting" type="submit">
            <i class="pi pi-check" aria-hidden="true"></i>
            {{ $t("save") }}
          </button>

          <!-- Удалить можно, пока по уроку никто не занимался (проверяет сервер) -->
          <button
            v-if="canDelete"
            type="button"
            class="btn btn-outline-danger ml-auto"
            :class="{ loading: deleting }"
            :disabled="saving || deleting"
            @click="remove()"
          >
            <i class="pi pi-trash" aria-hidden="true"></i>
            {{ $t("pages.lesson_edit.delete") }}
          </button>
        </div>
      </form>
    </template>
  </modal>
</template>

<script setup>
import modal from "../ui/modal.vue";
import { useNotify } from "~/composables/useNotify";
import { useConfirm } from "~/composables/useConfirm";

const props = defineProps({
  show: { type: Boolean, default: false },
  lesson: { type: Object, default: null },
  lessonTypes: { type: Array, default: () => [] },
  canDelete: { type: Boolean, default: false },
});
const emit = defineEmits(["close", "saved", "deleted"]);

const { $axiosPlugin } = useNuxtApp();
const { t } = useI18n();
const notify = useNotify();
const confirm = useConfirm();
const router = useRouter();

const form = ref(null);
const errors = ref({});
const saving = ref(false);
const deleting = ref(false);

// Форма заполняется при каждом открытии
watch(
  () => [props.show, props.lesson],
  () => {
    if (!props.show || !props.lesson) return;
    const l = props.lesson;
    form.value = {
      lesson_name: l.lesson_name || "",
      lesson_description: l.lesson_description || "",
      lesson_type_id: l.lesson_type_id,
      is_draft: !!l.is_draft,
      is_hidden: Number(l.show_status_id) === 2,
    };
    errors.value = {};
  },
  { immediate: true },
);

// Виден ли урок ученикам: до правки и с текущими галочками
const wasVisible = computed(
  () => !!props.lesson && !props.lesson.is_draft && Number(props.lesson.show_status_id) !== 2,
);
const willBeVisible = computed(() => !!form.value && !form.value.is_draft && !form.value.is_hidden);
const scheduledGroups = computed(() => Number(props.lesson?.scheduled_groups || 0));

const scheduleNote = computed(() => {
  if (!form.value) return "";
  if (wasVisible.value && !willBeVisible.value && scheduledGroups.value > 0) {
    return t("pages.lesson_edit.schedule_remove", { count: scheduledGroups.value });
  }
  if (!wasVisible.value && willBeVisible.value) {
    return t("pages.lesson_edit.schedule_insert");
  }
  return "";
});

const toErrorPage = (err) => {
  if (err.response) {
    router.push({
      path: "/error",
      query: { status: err.response.status, message: err.response.data?.message, url: err.request?.responseURL },
    });
  } else {
    router.push("/error");
  }
};

const save = async () => {
  if (saving.value) return;
  saving.value = true;
  errors.value = {};

  await $axiosPlugin
    .post("courses/update_lesson/" + props.lesson.lesson_id, {
      ...form.value,
      is_draft: form.value.is_draft ? 1 : 0,
      is_hidden: form.value.is_hidden ? 1 : 0,
    })
    .then((response) => {
      saving.value = false;
      const groups = Number(response.data?.schedule_groups || 0);
      notify(
        "success",
        groups > 0 ? t("pages.lesson_edit.saved_schedule", { count: groups }) : t("pages.lesson_edit.saved"),
      );
      emit("saved");
      emit("close");
    })
    .catch((err) => {
      saving.value = false;
      if (err.response?.status == 422) {
        errors.value = err.response.data;
      } else {
        emit("close");
        toErrorPage(err);
      }
    });
};

const remove = async () => {
  const ok = await confirm({
    title: t("pages.lesson_edit.delete"),
    message:
      t("pages.lesson_edit.delete_confirm", { name: props.lesson.lesson_name }) +
      (scheduledGroups.value > 0
        ? " " + t("pages.lesson_edit.schedule_remove", { count: scheduledGroups.value })
        : ""),
    confirmText: t("delete"),
    danger: true,
  });
  if (!ok) return;

  deleting.value = true;
  await $axiosPlugin
    .post("courses/delete_lesson/" + props.lesson.lesson_id)
    .then(() => {
      deleting.value = false;
      notify("success", t("pages.lesson_edit.deleted"));
      emit("deleted");
      emit("close");
    })
    .catch((err) => {
      deleting.value = false;
      if (err.response?.status == 409) {
        notify("warning", t("pages.lesson_edit.delete_blocked"));
      } else {
        emit("close");
        toErrorPage(err);
      }
    });
};

const close = () => {
  if (saving.value || deleting.value) return;
  emit("close");
};
</script>
