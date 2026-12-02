<template>
  <Teleport to="body">
    <modal
      :show="show"
      :onClose="close"
      :showLoader="false"
      :closeOnClickSelf="true"
      :className="'modal-md'"
    >
      <template v-slot:header_content>
        <h3>{{ $t("pages.login.switch_school") }}</h3>
      </template>
      <template v-slot:body_content>
        <div v-if="errors.message" class="form-error" role="alert">
          <i class="pi pi-exclamation-circle mt-0.5" aria-hidden="true"></i>
          <span>{{ errors.message }}</span>
        </div>

        <!-- Аккаунт не связан тем же Google/Telegram — подтверждаем паролем -->
        <form v-if="selected" @submit.prevent="go(selected)" novalidate>
          <p>
            {{
              $t("pages.login.switch_password", {
                school: decodeEntities(selected.school_name),
              })
            }}
          </p>
          <div class="form-group-border active mb-5">
            <i class="pi pi-lock"></i>
            <input
              ref="passwordRef"
              v-model="password"
              autocomplete="current-password"
              type="password"
              placeholder=" "
            />
            <label :class="{ 'label-error': errors.password }">
              {{ errors.password ? errors.password[0] : $t("form.password") }}
            </label>
          </div>
          <div class="btn-wrap">
            <button
              type="button"
              class="btn btn-light"
              :disabled="pending"
              @click="back"
            >
              <i class="pi pi-arrow-left" aria-hidden="true"></i>
              {{ $t("back") }}
            </button>
            <button
              type="submit"
              class="btn btn-primary"
              :class="{ loading: pending }"
              :disabled="pending || !password"
            >
              <i class="pi pi-arrow-right" aria-hidden="true"></i>
              {{ $t("pages.login.switch_go") }}
            </button>
          </div>
        </form>

        <template v-else>
          <p class="text-inactive">{{ $t("pages.login.switch_school_text") }}</p>
          <schoolPicker
            :schools="schools"
            :disabled="pending"
            :loadingId="pending ? loadingId : null"
            @pick="pick"
          />
        </template>
      </template>
    </modal>
  </Teleport>
</template>

<script setup>
import modal from "../ui/modal.vue";
import schoolPicker from "./schoolPicker.vue";
import { decodeEntities } from "../../utils/decodeEntities";
import { schoolOrigin } from "../../utils/schoolOrigin";

const props = defineProps({
  show: { type: Boolean, required: true },
  onClose: { type: Function, required: true },
  schools: { type: Array, required: true },
});

const { $axiosPlugin } = useNuxtApp();
const { t } = useI18n();

const selected = ref(null);
const password = ref("");
const passwordRef = ref(null);
const errors = ref({});
const pending = ref(false);
const loadingId = ref(null);

const back = () => {
  selected.value = null;
  password.value = "";
  errors.value = {};
};

const close = () => {
  if (pending.value) return;
  back();
  props.onClose();
};

const pick = (school) => {
  errors.value = {};
  if (school.linked) {
    go(school);
  } else {
    selected.value = school;
    nextTick(() => passwordRef.value?.focus());
  }
};

// Сервер выдаёт одноразовый код и закрывает текущий вход.
// Открываем вход нужной школы с кодом — там появится новый токен
const go = async (school) => {
  if (pending.value) return;
  pending.value = true;
  loadingId.value = school.user_id;

  await $axiosPlugin
    .post("auth/switch_school", {
      user_id: school.user_id,
      password: school.linked ? undefined : password.value,
    })
    .then((res) => {
      localStorage.setItem("subdomain", res.data.school_domain);
      useCookie("sanctum.token.cookie").value = null;
      window.location.href =
        schoolOrigin(res.data.school_domain) + "/auth/login?otc=" + res.data.code;
    })
    .catch((err) => {
      errors.value = err.response?.data || { message: t("an_error_occurred") };
      pending.value = false;
      loadingId.value = null;
    });
};
</script>
