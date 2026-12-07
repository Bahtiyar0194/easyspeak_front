<template>
  <div class="col-span-10 md:col-span-8 md:col-start-2 lg:col-span-6 lg:col-start-3 xl:col-span-4 xl:col-start-4">
    <authCard :pending="pending">
      <template v-slot:header_content>
        <h3>{{ $t("pages.invite.title") }}</h3>
      </template>
      <template v-slot:body_content>
        <client-only>
          <!-- Ссылку выключили, обновили или группу отправили в архив -->
          <div v-if="invalid" class="flex flex-col gap-4">
            <div class="db-notice danger">
              <div class="db-notice-icon" aria-hidden="true">
                <i class="pi pi-link"></i>
              </div>
              <p class="mb-0 flex-1 text-sm">{{ $t("pages.invite.invalid") }}</p>
            </div>
            <nuxt-link :to="localePath('/auth/login')" class="btn btn-light full">
              <i class="pi pi-sign-in" aria-hidden="true"></i>
              {{ $t("pages.login.sign_in") }}
            </nuxt-link>
          </div>

          <div v-else-if="info" class="flex flex-col gap-4">
            <inviteGroupCard :info="info" />

            <!-- Не вошёл: регистрация по ссылке или вход в свой аккаунт -->
            <template v-if="!info.state">
              <p class="mb-0 text-sm text-inactive">{{ $t("pages.invite.guest_text") }}</p>
              <nuxt-link
                :to="{ path: localePath('/auth/register'), query: { invite: token } }"
                class="btn btn-primary full"
              >
                <i class="pi pi-user-plus" aria-hidden="true"></i>
                {{ $t("pages.invite.register") }}
              </nuxt-link>
              <nuxt-link
                :to="{ path: localePath('/auth/login'), query: { redirect: '/invite/' + token } }"
                class="btn btn-light full"
              >
                <i class="pi pi-sign-in" aria-hidden="true"></i>
                {{ $t("pages.invite.have_account") }}
              </nuxt-link>
            </template>

            <!-- Вошедший ученик: присоединиться -->
            <template v-else-if="info.state === 'can_join'">
              <button
                type="button"
                class="btn btn-primary full"
                :class="{ loading: joining }"
                :disabled="joining"
                @click="join"
              >
                <i class="pi pi-check" aria-hidden="true"></i>
                {{ $t("pages.invite.join") }}
              </button>
            </template>

            <!-- Уже в группе, другая группа уровня, не ученик, другая школа -->
            <template v-else>
              <div class="db-notice" :class="{ danger: info.state !== 'member' }">
                <div class="db-notice-icon" aria-hidden="true">
                  <i :class="info.state === 'member' ? 'pi pi-check' : 'pi pi-info'"></i>
                </div>
                <p class="mb-0 flex-1 text-sm">
                  {{ $t("pages.invite.states." + info.state, { group: info.other_group || "" }) }}
                </p>
              </div>
              <nuxt-link :to="localePath('/dashboard')" class="btn btn-light full">
                <i class="pi pi-home" aria-hidden="true"></i>
                {{ $t("pages.dashboard.go_to_dashboard") }}
              </nuxt-link>
            </template>
          </div>
        </client-only>
      </template>
    </authCard>
  </div>
</template>

<script setup>
import authCard from "../../components/auth/authCard.vue";
import inviteGroupCard from "../../components/auth/inviteGroupCard.vue";
import { useRoute, useRouter } from "vue-router";
import { useNotify } from "~/composables/useNotify";
import { currentSubdomain, schoolSubdomainOrigin } from "~/utils/schoolOrigin";

const { t } = useI18n();
const { $axiosPlugin } = useNuxtApp();
const route = useRoute();
const router = useRouter();
const localePath = useLocalePath();
const notify = useNotify();

const token = String(route.params.token || "");
const pending = ref(true);
const invalid = ref(false);
const info = ref(null);
const joining = ref(false);

useHead({ title: t("pages.invite.title") });

definePageMeta({ layout: "auth" });

const load = async () => {
  pending.value = true;
  try {
    const res = await $axiosPlugin.get("groups/invite_info/" + encodeURIComponent(token));

    // Регистрация ученика — только на адресе его школы: переходим туда
    const domain = res.data?.school_domain;
    if (domain && currentSubdomain() !== domain) {
      window.location.replace(`${schoolSubdomainOrigin(domain)}/invite/${encodeURIComponent(token)}`);
      return;
    }

    info.value = res.data;
    pending.value = false;
  } catch (err) {
    invalid.value = true;
    pending.value = false;
  }
};

const join = async () => {
  if (joining.value) return;
  joining.value = true;
  try {
    const res = await $axiosPlugin.post("groups/invite_join/" + encodeURIComponent(token));
    notify(
      "success",
      res.data?.reason === "member"
        ? t("pages.invite.states.member")
        : t("pages.invite.joined", { group: info.value.group_name }),
    );
    router.push(localePath("/dashboard/schedule"));
  } catch (err) {
    joining.value = false;
    if (err.response?.data?.reason === "invalid") {
      invalid.value = true;
    } else {
      notify("danger", err.response?.data?.message || t("an_error_occurred"));
    }
  }
};

onMounted(load);
</script>
