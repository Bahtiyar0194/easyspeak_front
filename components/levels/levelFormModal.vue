<template>
  <!-- Добавление (levelSlug не задан) и правка уровня курса -->
  <modal
    :show="props.show"
    :onClose="close"
    :className="'modal-lg'"
    :showLoader="loading || saving"
    :closeOnClickSelf="false"
  >
    <template v-slot:header_content>
      <h4>
        {{ isEdit ? $t("pages.courses.manage.edit_level_title") : $t("pages.courses.manage.add_level_title") }}
      </h4>
    </template>
    <template v-slot:body_content>
      <form class="mt-2 flex flex-col gap-4" @submit.prevent="submit">
        <!-- Название и описание — на языках перевода курса -->
        <div v-for="code in langs" :key="'name_' + code" class="form-group-border active">
          <i class="pi pi-bookmark"></i>
          <input v-model="form.names[code]" autocomplete="off" type="text" placeholder=" " maxlength="100" />
          <label :class="{ 'label-error': errors['level_name_' + code] }">
            {{
              errors["level_name_" + code]
                ? errors["level_name_" + code][0]
                : $t("pages.courses.manage.level_name_in", { lang: $t("content_lang." + code) })
            }}
          </label>
        </div>

        <div v-for="code in langs" :key="'desc_' + code" class="form-group-border active">
          <i class="pi pi-align-left"></i>
          <textarea v-model="form.descriptions[code]" placeholder=" " rows="3" maxlength="1000"></textarea>
          <label :class="{ 'label-error': errors['level_description_' + code] }">
            {{
              errors["level_description_" + code]
                ? errors["level_description_" + code][0]
                : $t("pages.courses.manage.level_description_in", { lang: $t("content_lang." + code) })
            }}
          </label>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            class="btn btn-primary"
            :class="{ loading: saving }"
            :disabled="saving || loading || deleting"
            type="submit"
          >
            <i :class="isEdit ? 'pi pi-check' : 'pi pi-plus'" aria-hidden="true"></i>
            {{ isEdit ? $t("save") : $t("add") }}
          </button>

          <!-- Удалить уровень можно, пока по нему никто не учится (проверяет сервер) -->
          <button
            v-if="isEdit && props.onDeleted"
            type="button"
            class="btn btn-outline-danger ml-auto"
            :class="{ loading: deleting }"
            :disabled="saving || loading || deleting"
            @click="deleteLevel"
          >
            <i class="pi pi-trash" aria-hidden="true"></i>
            {{ $t("pages.courses.manage.delete_level") }}
          </button>
        </div>
      </form>
    </template>
  </modal>
</template>

<script setup>
import modal from "../ui/modal.vue";
import { useRouter } from "nuxt/app";
import { useNotify } from "~/composables/useNotify";
import { useConfirm } from "~/composables/useConfirm";

const props = defineProps({
  show: { type: Boolean, required: true },
  courseSlug: { type: String, required: true },
  // slug уровня для правки; пусто — добавление
  levelSlug: { type: String, required: false, default: "" },
  onClose: { type: Function, required: true },
  onSaved: { type: Function, required: false },
  // Задан — в режиме правки есть кнопка «Удалить уровень»
  onDeleted: { type: Function, required: false },
});

const { t } = useI18n();
const notify = useNotify();
const router = useRouter();
const { $axiosPlugin } = useNuxtApp();

const isEdit = computed(() => !!props.levelSlug);

// names / descriptions — по тегам языков перевода курса
const emptyForm = () => ({ names: {}, descriptions: {} });

const form = ref(emptyForm());
// Языки перевода курса (поля формы)
const langs = ref(["kk", "ru"]);
const errors = ref({});
const loading = ref(false);
const saving = ref(false);

const toErrorPage = (err) => {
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
};

const load = async () => {
  errors.value = {};
  form.value = emptyForm();

  loading.value = true;
  // Правка — данные уровня; добавление — только языки курса
  const url = isEdit.value
    ? `courses/manage/${props.courseSlug}/${props.levelSlug}`
    : `courses/manage/${props.courseSlug}`;
  await $axiosPlugin
    .get(url)
    .then((response) => {
      const l = response.data;
      langs.value = l.translation_langs?.length ? l.translation_langs : ["kk", "ru"];
      if (isEdit.value) {
        const names = {};
        const descriptions = {};
        Object.keys(l).forEach((key) => {
          if (key.startsWith("level_name_")) names[key.slice(11)] = l[key] || "";
          if (key.startsWith("level_description_")) descriptions[key.slice(18)] = l[key] || "";
        });
        form.value = { names, descriptions };
      }
      loading.value = false;
    })
    .catch((err) => {
      loading.value = false;
      props.onClose();
      toErrorPage(err);
    });
};

watch(
  () => props.show,
  (visible) => {
    if (visible) load();
  },
  { immediate: true },
);

const submit = async () => {
  if (saving.value) return;
  saving.value = true;
  errors.value = {};

  const url = isEdit.value
    ? `courses/manage/${props.courseSlug}/${props.levelSlug}/update`
    : `courses/manage/${props.courseSlug}/add_level`;

  const payload = {};
  langs.value.forEach((code) => {
    payload["level_name_" + code] = form.value.names[code] ?? "";
    payload["level_description_" + code] = form.value.descriptions[code] ?? "";
  });

  await $axiosPlugin
    .post(url, payload)
    .then((response) => {
      saving.value = false;
      notify("success", isEdit.value ? t("pages.courses.manage.level_saved") : t("pages.courses.manage.level_added"));
      props.onSaved?.(response.data);
      close();
    })
    .catch((err) => {
      saving.value = false;
      if (err.response?.status == 422) {
        errors.value = err.response.data;
      } else {
        close();
        toErrorPage(err);
      }
    });
};

const deleting = ref(false);
const confirm = useConfirm();

const deleteLevel = async () => {
  const ok = await confirm({
    title: t("pages.courses.manage.delete_level"),
    message: t("pages.courses.manage.delete_level_confirm", { name: form.value.names[langs.value[0]] || "" }),
    confirmText: t("delete"),
    danger: true,
  });
  if (!ok) return;

  deleting.value = true;
  await $axiosPlugin
    .post(`courses/manage/${props.courseSlug}/${props.levelSlug}/delete`)
    .then(() => {
      deleting.value = false;
      notify("success", t("pages.courses.manage.level_deleted"));
      props.onClose();
      props.onDeleted?.();
    })
    .catch((err) => {
      deleting.value = false;
      if (err.response?.status == 409) {
        notify("warning", t("pages.courses.manage.delete_blocked." + err.response.data.reason));
      } else {
        close();
        toErrorPage(err);
      }
    });
};

const close = () => {
  if (saving.value || deleting.value) return;
  props.onClose();
};
</script>
