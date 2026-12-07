<template>
  <div class="col-span-10 lg:col-span-6 lg:col-start-3">
    <authCard :pending="pending">
      <template v-slot:header_content>
        <h3>{{ $t("pages.register.title") }}</h3>
      </template>
      <template v-slot:body_content>
        <client-only>
          <form @submit.prevent="register" ref="formRef" novalidate>
            <div v-if="errors.message" class="form-error" role="alert">
              <i class="pi pi-exclamation-circle mt-0.5" aria-hidden="true"></i>
              <span>{{ errors.message }}</span>
            </div>
            <!-- Кто регистрируется: школа (два шага) или репетитор (один шаг,
                 доменное имя создаётся само) -->
            <div
              v-if="schoolStore.schoolData === null"
              class="grid sm:grid-cols-2 gap-2 mb-4"
              role="radiogroup"
              :aria-label="$t('pages.register.account_type')"
            >
              <label
                v-for="type in accountTypes"
                :key="type.value"
                class="choice-card account-type"
                :class="{ active: accountType === type.value }"
              >
                <input
                  type="radio"
                  class="sr-only"
                  :value="type.value"
                  :checked="accountType === type.value"
                  @change="setAccountType(type.value)"
                />
                <span class="flex items-center gap-3">
                  <span class="account-type-icon" aria-hidden="true">
                    <i :class="type.icon"></i>
                  </span>
                  <span class="flex flex-col gap-0.5">
                    <b>{{ $t(`pages.register.types.${type.value}.title`) }}</b>
                    <span class="text-xs text-inactive">{{
                      $t(`pages.register.types.${type.value}.text`)
                    }}</span>
                  </span>
                </span>
              </label>
            </div>

            <template v-if="schoolStore.schoolData === null && accountType === 'tutor'">
              <input type="hidden" name="account_type" value="tutor" />
              <div class="custom-grid mb-4">
                <locationSelect
                  :locations="locations"
                  :errors="errors"
                  colClass="col-span-12 md:col-span-6"
                />
              </div>
              <secondStep :errors="errors" />
              <p class="mt-3 mb-0 text-sm text-inactive">
                <i class="pi pi-info-circle" aria-hidden="true"></i>
                {{ $t("pages.register.tutor_domain_note") }}
              </p>
            </template>
            <template v-else-if="schoolStore.schoolData === null">
              <steps :currentStep="currentStep" :steps="registerSteps">
                <div
                  v-for="(step, index) in registerSteps"
                  :key="index"
                  :class="currentStep === index + 1 ? 'block' : 'hidden'"
                >
                  <component
                    v-if="step.component"
                    :is="step.component"
                    v-bind="step.props"
                  ></component>
                </div>
              </steps>
            </template>
            <template v-else>
              <!-- Регистрация по ссылке-приглашению: сразу в группу -->
              <inviteGroupCard v-if="inviteInfo" :info="inviteInfo" class="mb-4" />
              <div v-else-if="inviteInvalid" class="db-notice danger mb-4">
                <div class="db-notice-icon" aria-hidden="true">
                  <i class="pi pi-link"></i>
                </div>
                <p class="mb-0 flex-1 text-sm">{{ $t("pages.invite.invalid_register") }}</p>
              </div>
              <secondStep :errors="errors" />
            </template>

            <div class="mt-4 mb-0">
              <label class="custom-radio-checkbox">
                <input type="checkbox" v-model="accept" />
                <span
                  ><p>
                    {{ $t("pages.home.demo_modal.consent.text") }}
                    <button
                      type="button"
                      class="link-button"
                      @click.prevent="policyModalIsVisible = true"
                    >{{ $t("pages.home.demo_modal.consent.link") }}</button
                    >{{ $t("pages.home.demo_modal.consent.text_2") }}
                  </p></span
                >
              </label>
            </div>

            <button
              v-if="schoolStore.schoolData === null && accountType === 'tutor'"
              class="btn btn-primary"
              :class="{ loading: pending }"
              :disabled="!accept || pending"
              type="submit"
            >
              <i class="pi pi-check"></i>
              {{ $t("pages.register.submit") }}
            </button>
            <template v-else-if="schoolStore.schoolData === null">
              <div class="btn-wrap">
                <button
                  v-if="currentStep > 1"
                  class="btn btn-light"
                  @click="backToStep(currentStep - 1)"
                  type="button"
                >
                  <i class="pi pi-arrow-left"></i>
                  {{ $t("back") }}
                </button>

                <button
                  class="btn btn-primary"
                  :class="{ loading: pending }"
                  :disabled="!accept || pending"
                  type="submit"
                >
                  <template v-if="currentStep !== registerSteps.length">
                    <i class="pi pi-arrow-right"></i>
                    {{ $t("continue") }}
                  </template>
                  <template v-else>
                    <i class="pi pi-check"></i>
                    {{ $t("save") }}
                  </template>
                </button>
              </div>
            </template>
            <button
              v-else
              class="btn btn-primary"
              :class="{ loading: pending }"
              :disabled="!accept || pending"
              type="submit"
            >
              <i class="pi pi-arrow-right"></i>
              {{ $t("continue") }}
            </button>

            <p v-if="!accept" class="text-xs text-inactive mt-2 mb-0">
              {{ $t("pages.register.consent_required") }}
            </p>

            <p class="mt-4 mb-0">
              {{ $t("pages.register.have_an_account") }}
              <!-- По приглашению — после входа вернёмся к нему и присоединимся -->
              <nuxt-link
                :to="
                  inviteInfo
                    ? { path: localePath('/auth/login'), query: { redirect: '/invite/' + inviteToken } }
                    : localePath('/auth/login')
                "
              >
                {{ $t("pages.login.sign_in") }}
              </nuxt-link>
            </p>
          </form>
        </client-only>
      </template>
    </authCard>
  </div>

  <modal
    :show="policyModalIsVisible"
    :onClose="() => (policyModalIsVisible = false)"
    :className="'modal-full'"
    :showLoader="false"
    :closeOnClickSelf="true"
  >
    <template v-slot:header_content>
      <h3>{{ $t("pages.privacy-policy.title") }}</h3>
    </template>
    <template v-slot:body_content>
      <content />
    </template>
  </modal>
</template>

<script setup>
import modal from "../../components/ui/modal.vue";
import authCard from "../../components/auth/authCard.vue";
import { useRoute, useRouter } from "vue-router";
import steps from "../../components/ui/steps.vue";
import firstStep from "../../components/auth/register/firstStep.vue";
import secondStep from "../../components/auth/register/secondStep.vue";
import locationSelect from "../../components/auth/register/locationSelect.vue";
import content from "../../components/privacy-policy/content.vue";
import inviteGroupCard from "../../components/auth/inviteGroupCard.vue";
import { useNotify } from "~/composables/useNotify";
import { currentSubdomain, schoolSubdomainOrigin } from "~/utils/schoolOrigin";

const { t, localeProperties } = useI18n();
const { $axiosPlugin } = useNuxtApp();
const route = useRoute();
const router = useRouter();

const pending = ref(true);
const errors = ref([]);
const accept = ref(false);
const locations = ref([]);
const schoolStore = useSchoolStore();
const policyModalIsVisible = ref(false);

const gtm = ref(null);

const formRef = ref(null);
const notify = useNotify();

// ===== Регистрация по ссылке-приглашению в группу (?invite=код) =====
const inviteToken = typeof route.query.invite === "string" ? route.query.invite : "";
const inviteInfo = ref(null);
const inviteInvalid = ref(false);

// true — переходим на адрес школы приглашения (страница перезагрузится)
const loadInvite = async () => {
  if (!inviteToken) return false;
  try {
    const res = await $axiosPlugin.get("groups/invite_info/" + encodeURIComponent(inviteToken));
    const domain = res.data?.school_domain;
    // Ученик регистрируется только на адресе своей школы
    if (domain && currentSubdomain() !== domain) {
      window.location.replace(
        `${schoolSubdomainOrigin(domain)}/auth/register?invite=${encodeURIComponent(inviteToken)}`,
      );
      return true;
    }
    inviteInfo.value = res.data;
  } catch (e) {
    inviteInvalid.value = true;
  }
  return false;
};

const registerSteps = [
  {
    title: t("form.school_data"),
    component: firstStep,
    props: { errors, locations },
  },
  {
    title: t("form.school_owner_data"),
    component: secondStep,
    props: {
      errors,
    },
  },
];

const currentStep = ref(1);

const backToStep = (step) => {
  currentStep.value = step;
};

// Школа или репетитор. Ссылка ?type=tutor сразу открывает форму репетитора
const accountTypes = [
  { value: "school", icon: "pi pi-building-columns" },
  { value: "tutor", icon: "pi pi-user" },
];
const accountType = ref(route.query.type === "tutor" ? "tutor" : "school");

const setAccountType = (value) => {
  if (accountType.value === value) return;
  accountType.value = value;
  currentStep.value = 1;
  errors.value = [];
};

useHead({
  title: t("pages.register.title"),
  meta: [{ name: "description", content: t("pages.home.description") }],
});

definePageMeta({
  layout: "auth",
  middleware: ["sanctum:guest"],
});

const register = async () => {
  if (pending.value || !accept.value) return;
  pending.value = true;
  const formData = new FormData(formRef.value);
  formData.append("lang", localeProperties.value.code);
  formData.append("step", currentStep.value);

  if (schoolStore.schoolData) {
    formData.append("first_registration", false);
    formData.append("school_domain", schoolStore.schoolData.school_domain);
    if (inviteInfo.value) formData.append("invite_token", inviteToken);
  } else {
    formData.append("first_registration", true);
  }

  await $axiosPlugin
    .post("/auth/register", formData)
    .then((res) => {
      errors.value = [];
      if (res.data.step) {
        currentStep.value = res.data.step + 1;
        pending.value = false;
      } else {
        gtm.value?.push({
          event: "sign_up",
          user_type: schoolStore.schoolData
            ? "student"
            : accountType.value === "tutor"
              ? "tutor"
              : "school_owner",
        });

        if (schoolStore.schoolData) {
          // По приглашению: сообщаем, что ученик уже в группе
          if (res.data.invite_group) {
            notify("success", t("pages.invite.registered_joined", { group: res.data.invite_group }), {
              timeout: 8000,
            });
          } else if (inviteInfo.value) {
            notify("warning", t("pages.invite.registered_not_joined"), { timeout: 10000 });
          }
          router.push("/dashboard");
        } else {
          window.location.replace(
            "http://" +
              res.data.school_domain +
              "." +
              window.location.host +
              "/auth/login",
          );
        }
      }
    })
    .catch((err) => {
      errors.value = err.response?.data || { message: t("an_error_occurred") };
      pending.value = false;
      return;
    });
};

const getCities = async () => {
  await $axiosPlugin
    .get("/locations/get")
    .then((res) => {
      locations.value = res.data;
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

onMounted(async () => {
  gtm.value = window.dataLayer;
  if (await loadInvite()) return;
  pending.value = false;
  getCities();
});
</script>
