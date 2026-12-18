<template>
  <div class="auth-page">
    <authCard :pending="pending">
      <template v-slot:header_content>
        <h3>{{ $t("pages.verify-email.title") }}</h3>
      </template>
      <template v-slot:body_content>
        <div v-if="!pending" class="text-center">
          <template v-if="result">
            <i class="pi pi-check-circle text-5xl text-success" aria-hidden="true"></i>
            <p class="mt-3">
              {{ $t("pages.verify-email.success", { name: result.first_name }) }}
            </p>
            <a class="btn btn-primary full mt-4" :href="dashboardUrl">
              <i class="pi pi-home" aria-hidden="true"></i>
              {{ $t("pages.dashboard.go_to_dashboard") }}
            </a>
          </template>
          <template v-else>
            <i class="bi bi-link-45deg text-5xl text-danger" aria-hidden="true"></i>
            <p class="mt-2">{{ $t("pages.verify-email.invalid") }}</p>
            <nuxt-link class="btn btn-primary full mt-4" :to="localePath('/auth/login')">
              <i class="pi pi-sign-in" aria-hidden="true"></i>
              {{ $t("pages.login.sign_in") }}
            </nuxt-link>
          </template>
        </div>
      </template>
    </authCard>
  </div>
</template>
<script setup>
import authCard from "../../../components/auth/authCard.vue";
import { useRoute } from "nuxt/app";
import { schoolSubdomainOrigin } from "~/utils/schoolOrigin";

const { t } = useI18n();
const { $axiosPlugin } = useNuxtApp();
const route = useRoute();

const pending = ref(true);
const result = ref(null);

// Кабинет — на адресе школы; если там не вошли, откроется страница входа
const dashboardUrl = computed(() =>
  result.value?.school_domain
    ? `${schoolSubdomainOrigin(result.value.school_domain)}/dashboard`
    : "/dashboard",
);

useHead({
  title: t("pages.verify-email.title"),
  meta: [{ name: "robots", content: "noindex" }],
});

definePageMeta({
  layout: "auth",
});

onMounted(async () => {
  try {
    const res = await $axiosPlugin.post("/auth/verify_email/" + route.params.hash);
    result.value = res.data;
  } catch (e) {
    result.value = null;
  } finally {
    pending.value = false;
  }
});
</script>
