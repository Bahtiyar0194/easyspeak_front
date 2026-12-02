<template>
  <div class="col-span-10 md:col-span-6 md:col-start-3 lg:col-span-4 lg:col-start-4">
    <authCard :pending="pending">
      <template v-slot:header_content>
        <h3>{{ $t(choice ? "pages.login.choose_school" : "pages.login.title") }}</h3>
      </template>
      <template v-slot:body_content>
        <!-- Аккаунт есть в нескольких школах: выбираем, куда войти -->
        <div v-if="choice">
          <p class="text-inactive">{{ $t("pages.login.choose_school_text") }}</p>
          <schoolPicker
            :schools="choice.schools"
            :disabled="pending"
            :loadingId="pickingId"
            @pick="pickSchool"
          />
          <button
            type="button"
            class="btn btn-light full mt-4"
            :disabled="pending"
            @click="choice = null"
          >
            <i class="pi pi-arrow-left" aria-hidden="true"></i>
            {{ $t("pages.login.back_to_login") }}
          </button>
        </div>

        <form v-else @submit.prevent="signIn" ref="formRef" novalidate>
          <div
            v-if="errors.auth_failed || errors.message"
            class="form-error"
            role="alert"
          >
            <i class="pi pi-exclamation-circle mt-0.5" aria-hidden="true"></i>
            <span>
              {{ errors.auth_failed ? errors.auth_failed[0] : errors.message }}
              <nuxt-link
                v-if="socialNotFound"
                :to="localePath('/auth/register')"
                class="block mt-1 font-semibold"
              >
                {{ $t("pages.login.create_school") }}
              </nuxt-link>
            </span>
          </div>
          <!-- Школа известна (поддомен или выбрана раньше) — показываем её.
               Иначе школу найдём по email и паролю -->
          <client-only>
            <div
              v-if="schoolStore.schoolData"
              class="border-inactive p-4 mb-5 rounded-xl"
            >
              <p class="mb-1">
                {{ $t("form.school_name") }}:
                <b>{{ schoolStore.schoolData.school_name }}</b>
              </p>
              <p class="mb-0">
                {{ $t("form.school_domain") }}:
                <b>{{ schoolStore.schoolData.school_domain }}</b>
              </p>

              <div v-if="!isSubdomain()" class="btn-wrap justify-end mt-4">
                <button
                  type="button"
                  class="btn btn-sm btn-light"
                  @click="resetSchool()"
                >
                  {{ $t("form.reset_school") }}
                </button>
              </div>
            </div>
          </client-only>
          <div class="form-group-border active mb-5">
            <i class="pi pi-at"></i>
            <input
              autocomplete="username"
              name="email"
              type="email"
              inputmode="email"
              autocapitalize="none"
              spellcheck="false"
              placeholder=" "
            />
            <label :class="{ 'label-error': errors.email }">
              {{ errors.email ? errors.email[0] : $t("form.email") }}
            </label>
          </div>

          <div class="form-group-border active mb-5">
            <i class="pi pi-lock"></i>
            <input
              autocomplete="current-password"
              name="password"
              :type="showPassword ? 'text' : 'password'"
              placeholder=" "
            />
            <label :class="{ 'label-error': errors.password }">
              {{ errors.password ? errors.password[0] : $t("form.password") }}
            </label>
            <button
              type="button"
              @click="showPassword = !showPassword"
              class="show-password"
              :title="$t(showPassword ? 'form.hide_password' : 'form.show_password')"
              :aria-label="$t(showPassword ? 'form.hide_password' : 'form.show_password')"
              :aria-pressed="showPassword"
            >
              <i class="pi pi-eye" v-if="showPassword" aria-hidden="true"></i>
              <i class="pi pi-eye-slash" v-else aria-hidden="true"></i>
            </button>
          </div>

          <p class="mb-1">
            {{ $t("pages.login.forgot_password") }}
            <nuxt-link :to="localePath('/auth/password-recovery')">
              {{ $t("pages.login.password_recovery") }}
            </nuxt-link>
          </p>

          <p>
            {{ $t("pages.login.dont_have_an_account") }}
            <nuxt-link :to="localePath('/auth/register')">
              {{ $t("pages.register.title") }}
            </nuxt-link>
          </p>

          <button
            type="submit"
            class="btn btn-primary full"
            :class="{ loading: pending }"
            :disabled="pending"
          >
            <i class="pi pi-arrow-right" aria-hidden="true"></i>
            {{ $t("continue") }}
          </button>

          <div class="relative flex justify-between items-center my-5">
            <div class="flex-1 !border-t-0 border-inactive"></div>
            <div class="px-4 font-medium select-none">
              <div>{{ $t("or") }}</div>
            </div>
            <div class="flex-1 !border-t-0 border-inactive"></div>
          </div>

          <div class="flex flex-col gap-2">
            <button
              type="button"
              class="btn btn-light !w-full"
              @click="signBy('google')"
            >
              <img :src="'/images/google/logo.svg'" class="w-5 max-md:w-6" alt="" />
              {{ $t("pages.login.methods.google.title") }}
            </button>

            <button
              type="button"
              class="btn btn-light !w-full"
              @click="signBy('telegram')"
            >
              <img :src="'/images/telegram/logo.svg'" class="w-5 max-md:w-6" alt="" />
              {{ $t("pages.login.methods.telegram.title") }}
            </button>
          </div>
        </form>
      </template>
    </authCard>
  </div>
</template>

<script setup>
import authCard from "../../components/auth/authCard.vue";
import schoolPicker from "../../components/auth/schoolPicker.vue";
import { useCookie, useRoute, useRouter } from "nuxt/app";
import { useRuntimeConfig } from "nuxt/app";
import { isSubdomain } from "../../utils/isSubdomain";

const { t, localeProperties } = useI18n();
const { $axiosPlugin } = useNuxtApp();
const route = useRoute();
const router = useRouter();
const config = useRuntimeConfig();

const gtm = ref(null);

const pending = ref(true);
const errors = ref([]);
const showPassword = ref(false);
const socialNotFound = ref(false);

// Выбор школы: { ticket, schools } — когда аккаунт есть в нескольких школах
const choice = ref(null);
const pickingId = ref(null);
// Каким способом входили — для аналитики после выбора школы
const loginMethod = ref("email");

const schoolStore = useSchoolStore();

const formRef = ref(null);

useHead({
  title: t("pages.login.title"),
  meta: [{ name: "description", content: t("pages.home.description") }],
});

definePageMeta({
  layout: "auth",
  middleware: ["sanctum:guest"],
});

onMounted(() => {
  pending.value = false;
  gtm.value = window.dataLayer;

  if (route.query.otc) {
    otCodeHandle();
  } else if (route.query.pick) {
    loadChoice(route.query.pick);
  } else if (route.query.social_error === "not_found") {
    socialNotFound.value = true;
    errors.value = { message: t("pages.login.social_not_found") };
  }

  if (!document.getElementById("telegram-widget-script")) {
    const script = document.createElement("script");
    script.id = "telegram-widget-script";
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.async = true;
    document.head.appendChild(script);
  }
});

const showError = (err) => {
  errors.value = err.response?.data || { message: t("an_error_occurred") };
};

// Вход выполнен: запоминаем школу и токен, открываем кабинет
const finishLogin = (data, method) => {
  localStorage.setItem("subdomain", data.school_domain);

  const sanctumToken = useCookie("sanctum.token.cookie");
  sanctumToken.value = data.token;

  gtm.value?.push({
    event: "sign_in",
    method: method,
    user_type: "student",
  });

  window.location.href = route.query.redirect || "/dashboard";
};

async function signIn() {
  // Повторный Enter во время входа не отправляет форму второй раз.
  if (pending.value) return;
  pending.value = true;
  socialNotFound.value = false;

  const formData = new FormData(formRef.value);
  formData.append("lang", localeProperties.value.code);

  // Школа известна — входим в неё. Нет — сервер найдёт школы по email и паролю
  if (schoolStore.schoolData) {
    formData.append("school_domain", schoolStore.schoolData.school_domain);
  }

  await $axiosPlugin
    .post("/auth/login", formData)
    .then((res) => {
      errors.value = [];
      if (res.data.choose_school) {
        loginMethod.value = "email";
        choice.value = { ticket: res.data.ticket, schools: res.data.schools };
        pending.value = false;
      } else {
        finishLogin(res.data, "email");
      }
    })
    .catch((err) => {
      showError(err);
      pending.value = false;
    });
}

// Список школ по билету — после входа через Google/Telegram
const loadChoice = async (ticket) => {
  pending.value = true;
  loginMethod.value = "gmail";

  await $axiosPlugin
    .post("/auth/pick_school/list", { ticket })
    .then((res) => {
      choice.value = { ticket, schools: res.data.schools };
    })
    .catch(showError)
    .finally(() => {
      pending.value = false;
      router.replace({ query: {} });
    });
};

const pickSchool = async (school) => {
  if (pending.value) return;
  pending.value = true;
  pickingId.value = school.user_id;

  await $axiosPlugin
    .post("/auth/pick_school", {
      ticket: choice.value.ticket,
      user_id: school.user_id,
      lang: localeProperties.value.code,
    })
    .then((res) => {
      finishLogin(res.data, loginMethod.value);
    })
    .catch((err) => {
      // Билет истёк — возвращаемся к форме входа
      showError(err);
      choice.value = null;
      pending.value = false;
      pickingId.value = null;
    });
};

const signBy = async (method) => {
  pending.value = true;

  const currentOrigin = encodeURIComponent(window.location.origin);
  const lang = localeProperties.value.code;

  // Школа не выбрана: сервер найдёт аккаунты по Google/Telegram во всех школах
  if (!schoolStore.schoolData) {
    window.location.href = `${config.public.apiBase}/auth/${method}/redirect?return_url=${currentOrigin}&lang_tag=${lang}`;
    return;
  }

  await $axiosPlugin
    .post("/school/get_school_by_domain", {
      school_domain: schoolStore.schoolData.school_domain,
      lang: lang,
    })
    .then((res) => {
      errors.value = [];
      window.location.href = `${config.public.apiBase}/auth/${method}/redirect?return_url=${currentOrigin}&school_id=${res.data.school_id}&lang_tag=${lang}`;
    })
    .catch((err) => {
      showError(err);
      pending.value = false;
    });
};

const otCodeHandle = async () => {
  pending.value = true;

  await $axiosPlugin
    .post("/auth/one_time_code", {
      code: route.query.otc,
      lang: localeProperties.value.code,
    })
    .then((res) => {
      errors.value = [];
      finishLogin(res.data, "gmail");
    })
    .catch((err) => {
      showError(err);
      pending.value = false;
    });
};

async function resetSchool() {
  await schoolStore.resetSchool();
}
</script>
