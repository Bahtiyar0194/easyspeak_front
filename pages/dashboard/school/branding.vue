<template>
  <div class="col-span-12">
    <div class="page-head">
      <div class="min-w-0">
        <nuxt-link :to="localePath('/dashboard/school')" class="text-sm inline-flex items-center gap-1.5 mb-1">
          <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
          {{ $t("pages.school.title") }}
        </nuxt-link>
        <h2 class="page-title">{{ $t("pages.branding.title") }}</h2>
        <p class="mb-0 text-inactive">{{ $t("pages.branding.subtitle") }}</p>
      </div>
    </div>
  </div>

  <client-only>
    <!-- Оформление меняет только владелец -->
    <div v-if="!isOwner" class="col-span-12">
      <div class="db-notice">
        <i class="pi pi-lock" aria-hidden="true"></i>
        <span>{{ $t("pages.branding.owner_only") }}</span>
      </div>
    </div>

    <div v-else-if="loading" class="col-span-12 grid gap-5 lg:grid-cols-12" aria-busy="true">
      <div class="lg:col-span-7 flex flex-col gap-5">
        <div v-for="n in 3" :key="n" class="skeleton h-48 !rounded-2xl"></div>
      </div>
      <div class="lg:col-span-5 skeleton h-80 !rounded-2xl"></div>
    </div>

    <template v-else-if="form">
      <div class="col-span-12 lg:col-span-7 flex flex-col gap-5">
        <!-- Цвет -->
        <section class="school-card">
          <div class="school-card-head">
            <span class="school-card-icon"><i class="pi pi-palette" aria-hidden="true"></i></span>
            <h4 class="mb-0">{{ $t("pages.branding.color") }}</h4>
          </div>
          <div class="brand-swatches" role="radiogroup" :aria-label="$t('pages.branding.color')">
            <button
              v-for="color in colors"
              :key="color.color_id"
              type="button"
              role="radio"
              class="brand-swatch"
              :class="{ active: form.color_id === color.color_id }"
              :style="{ '--swatch': PALETTE[color.color_class].swatch }"
              :aria-checked="form.color_id === color.color_id"
              :title="colorName(color)"
              @click="form.color_id = color.color_id"
            >
              <span class="brand-swatch-dot" aria-hidden="true">
                <i v-if="form.color_id === color.color_id" class="pi pi-check"></i>
              </span>
              <span class="brand-swatch-name">{{ colorName(color) }}</span>
            </button>
          </div>
        </section>

        <!-- Шрифты -->
        <section class="school-card">
          <div class="school-card-head">
            <span class="school-card-icon"><i class="pi pi-pencil" aria-hidden="true"></i></span>
            <h4 class="mb-0">{{ $t("pages.branding.fonts") }}</h4>
          </div>

          <div v-for="field in fontFields" :key="field" class="flex flex-col gap-2">
            <p class="mb-0 text-sm font-semibold">{{ $t(`pages.branding.${field}`) }}</p>
            <div class="brand-fonts" role="radiogroup" :aria-label="$t(`pages.branding.${field}`)">
              <button
                v-for="font in fonts"
                :key="font.font_id"
                type="button"
                role="radio"
                class="brand-font"
                :class="{ active: form[field + '_id'] === font.font_id }"
                :aria-checked="form[field + '_id'] === font.font_id"
                @click="form[field + '_id'] = font.font_id"
              >
                <span class="brand-font-sample" :style="{ fontFamily: fontFamily(font) }" aria-hidden="true">Аа Әә</span>
                <span class="brand-font-name">{{ font.font_name }}</span>
              </button>
            </div>
          </div>
        </section>

        <!-- Тема -->
        <section class="school-card">
          <div class="school-card-head">
            <span class="school-card-icon"><i class="pi pi-sun" aria-hidden="true"></i></span>
            <h4 class="mb-0">{{ $t("pages.branding.theme") }}</h4>
          </div>
          <div class="grid sm:grid-cols-3 gap-2" role="radiogroup" :aria-label="$t('pages.branding.theme')">
            <label
              v-for="theme in themes"
              :key="theme.theme_id"
              class="choice-card account-type"
              :class="{ active: form.theme_id === theme.theme_id }"
            >
              <input
                type="radio"
                class="sr-only"
                :checked="form.theme_id === theme.theme_id"
                @change="form.theme_id = theme.theme_id"
              />
              <span class="flex items-center gap-3">
                <span class="account-type-icon" aria-hidden="true">
                  <i :class="themeIcon(theme.theme_id)"></i>
                </span>
                <b class="text-sm">{{ $t(`pages.branding.themes.${theme.theme_slug}`) }}</b>
              </span>
            </label>
          </div>
        </section>

        <!-- Логотип: загружается сразу, без кнопки «Сохранить» -->
        <section class="school-card">
          <div class="school-card-head">
            <span class="school-card-icon"><i class="pi pi-image" aria-hidden="true"></i></span>
            <h4 class="mb-0">{{ $t("pages.branding.logo") }}</h4>
          </div>
          <p class="mb-0 text-sm text-inactive">{{ $t("pages.branding.logo_hint") }}</p>

          <div class="grid sm:grid-cols-2 gap-3">
            <div v-for="slot in logoSlots" :key="slot.variable" class="brand-logo-slot" :class="slot.variable">
              <p class="brand-logo-label">{{ $t(`pages.branding.${slot.variable}`) }}</p>
              <div class="brand-logo-preview">
                <img v-if="slot.url" :src="slot.url" alt="" />
                <span v-else class="text-sm opacity-60">{{ $t("pages.branding.no_logo") }}</span>
              </div>
              <p v-if="logoErrors[slot.variable]" class="mb-0 text-xs text-danger">{{ logoErrors[slot.variable] }}</p>
              <div class="btn-wrap">
                <label class="btn btn-sm btn-light" :class="{ loading: logoPending === slot.variable }">
                  <i class="pi pi-upload" aria-hidden="true"></i>
                  {{ slot.url ? $t("pages.branding.replace") : $t("pages.branding.upload") }}
                  <input
                    type="file"
                    class="sr-only"
                    accept="image/png,image/jpeg,image/webp"
                    :disabled="Boolean(logoPending)"
                    @change="uploadLogo(slot.variable, $event)"
                  />
                </label>
                <button
                  v-if="slot.url"
                  type="button"
                  class="btn btn-sm btn-light text-danger"
                  :disabled="Boolean(logoPending)"
                  @click="deleteLogo(slot.variable)"
                >
                  <i class="pi pi-trash" aria-hidden="true"></i>
                  {{ $t("pages.branding.delete") }}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Предпросмотр: вся страница уже в новом оформлении, здесь — образец элементов -->
      <div class="col-span-12 lg:col-span-5">
        <div class="brand-preview-wrap">
          <section class="school-card brand-preview">
            <p class="mb-0 text-xs uppercase tracking-wide text-inactive">{{ $t("pages.branding.preview") }}</p>
            <schoolLogo />
            <h3 class="mb-0">{{ $t("pages.branding.sample_title") }}</h3>
            <p class="mb-0">{{ $t("pages.branding.sample_text") }}</p>
            <div class="brand-preview-progress" aria-hidden="true"><span></span></div>
            <div class="btn-wrap">
              <button type="button" class="btn btn-primary" tabindex="-1">
                <i class="pi pi-play" aria-hidden="true"></i>
                {{ $t("pages.branding.sample_button") }}
              </button>
              <button type="button" class="btn btn-light" tabindex="-1">{{ $t("pages.branding.sample_secondary") }}</button>
            </div>
            <a href="#" class="text-sm" @click.prevent>{{ $t("pages.branding.sample_link") }}</a>
          </section>

          <div class="brand-actions">
            <p class="mb-0 text-sm text-inactive">
              {{ dirty ? $t("pages.branding.unsaved") : $t("pages.branding.saved_state") }}
            </p>
            <div class="btn-wrap">
              <button type="button" class="btn btn-light" :disabled="saving" @click="resetDefault">
                {{ $t("pages.branding.reset_default") }}
              </button>
              <button type="button" class="btn btn-light" :disabled="!dirty || saving" @click="cancel">
                {{ $t("cancel") }}
              </button>
              <button
                type="button"
                class="btn btn-primary"
                :class="{ loading: saving }"
                :disabled="!dirty || saving"
                @click="save"
              >
                <i class="pi pi-check" aria-hidden="true"></i>
                {{ $t("save") }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>
  </client-only>
</template>

<script setup>
import schoolLogo from "../../../components/ui/schoolLogo.vue";
import { PALETTE, FONTS, applyBranding, fontHref, loadFont } from "../../../utils/schoolBranding";

const { $axiosPlugin } = useNuxtApp();
const { t } = useI18n();
const notify = useNotify();
const localePath = useLocalePath();
const schoolStore = useSchoolStore();
const authUser = useSanctumUser();

useHead({ title: t("pages.branding.title") });

definePageMeta({
  layout: "dashboard",
  middleware: ["sanctum:auth"],
});

const isOwner = computed(() => Number(authUser.value?.current_role_id) === 2);

const loading = ref(true);
const saving = ref(false);
const colors = ref([]);
const fonts = ref([]);
const themes = ref([]);
// Сохранённые значения и то, что выбрано сейчас
const saved = ref(null);
const form = ref(null);

const fontFields = ["title_font", "body_font"];

const logoPending = ref(null);
const logoErrors = ref({});

const apiBase = useRuntimeConfig().public.apiBase;
const logoSlots = computed(() => {
  const school = schoolStore.schoolData || {};
  return [
    { variable: "light_logo", url: school.light_theme_logo ? `${apiBase}/school/get_logo/${school.light_theme_logo}/light_logo` : null },
    { variable: "dark_logo", url: school.dark_theme_logo ? `${apiBase}/school/get_logo/${school.dark_theme_logo}/dark_logo` : null },
  ];
});

const pick = (school) => ({
  color_id: school.color_id,
  title_font_id: school.title_font_id,
  body_font_id: school.body_font_id,
  theme_id: school.theme_id,
});

const dirty = computed(
  () => form.value && saved.value && JSON.stringify(form.value) !== JSON.stringify(saved.value),
);

const colorName = (color) => t(`pages.branding.colors.${color.color_class}`);
const fontFamily = (font) => `'${FONTS[font.font_class]?.family || font.font_name}', sans-serif`;
const themeIcon = (id) => ({ 1: "pi pi-sliders-h", 2: "pi pi-sun", 3: "pi pi-moon" })[id] || "pi pi-sun";

// Выбранные id → классы, которые понимает applyBranding
const brandingOf = (values) => ({
  color_scheme_class: colors.value.find((c) => c.color_id === values.color_id)?.color_class,
  title_font_class: fonts.value.find((f) => f.font_id === values.title_font_id)?.font_class,
  body_font_class: fonts.value.find((f) => f.font_id === values.body_font_id)?.font_class,
  theme_id: values.theme_id,
});

// Любой выбор сразу показываем на всей странице (без сохранения в кэш)
watch(
  form,
  (values) => {
    if (values) applyBranding(brandingOf(values), { persist: false });
  },
  { deep: true },
);

const load = async () => {
  loading.value = true;
  try {
    const { data } = await $axiosPlugin.get("school/get_attributes");
    // Только варианты, для которых есть оформление на фронте
    colors.value = data.colors.filter((c) => PALETTE[c.color_class]);
    fonts.value = data.fonts.filter((f) => FONTS[f.font_class]);
    themes.value = data.themes;
    // Образцы шрифтов в карточках
    fonts.value.forEach((f) => loadFont(fontHref(f.font_class)));
    saved.value = pick(data.school);
    form.value = { ...saved.value };
  } catch (e) {
    notify("danger", t("an_error_occurred"));
  } finally {
    loading.value = false;
  }
};

const save = async () => {
  if (saving.value || !dirty.value) return;
  saving.value = true;
  try {
    await $axiosPlugin.post("school/set_attributes", form.value);
    saved.value = { ...form.value };
    // Обновит данные школы и сохранит оформление для следующих загрузок
    await schoolStore.getSchool();
    notify("success", t("pages.branding.saved"));
  } catch (e) {
    notify("danger", t("an_error_occurred"));
  } finally {
    saving.value = false;
  }
};

const cancel = () => {
  form.value = { ...saved.value };
};

// Стандартное оформление: синий, Roboto, тема на выбор пользователя
const resetDefault = () => {
  const accent = colors.value.find((c) => c.color_class === "accent");
  const roboto = fonts.value.find((f) => f.font_class === "roboto");
  form.value = {
    color_id: accent?.color_id ?? form.value.color_id,
    title_font_id: roboto?.font_id ?? form.value.title_font_id,
    body_font_id: roboto?.font_id ?? form.value.body_font_id,
    theme_id: 1,
  };
};

const uploadLogo = async (variable, event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file || logoPending.value) return;

  logoPending.value = variable;
  logoErrors.value = {};
  const formData = new FormData();
  formData.append("logo_variable", variable);
  formData.append("logo_file", file);

  try {
    await $axiosPlugin.post("school/upload_logo", formData);
    await schoolStore.getSchool();
    // getSchool применил сохранённое оформление — возвращаем то, что выбрано сейчас
    applyBranding(brandingOf(form.value), { persist: false });
  } catch (e) {
    logoErrors.value = { [variable]: e.response?.data?.logo_file?.[0] || t("an_error_occurred") };
  } finally {
    logoPending.value = null;
  }
};

const deleteLogo = async (variable) => {
  if (logoPending.value) return;
  logoPending.value = variable;
  try {
    await $axiosPlugin.post(`school/delete_logo/${variable}`);
    await schoolStore.getSchool();
    applyBranding(brandingOf(form.value), { persist: false });
  } catch (e) {
    notify("danger", t("an_error_occurred"));
  } finally {
    logoPending.value = null;
  }
};

onMounted(() => {
  if (isOwner.value) load();
  else loading.value = false;
});

// Ушли без сохранения — возвращаем сохранённое оформление школы
onBeforeUnmount(() => {
  if (dirty.value) applyBranding(schoolStore.schoolData);
});
</script>
