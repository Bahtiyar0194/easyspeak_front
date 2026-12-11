<template>
  <div class="col-span-12">
    <div class="custom-grid">
      <!-- Месяц отчёта -->
      <div class="col-span-12 sm:col-span-6 lg:col-span-4">
        <div class="form-group-border select active label-active">
          <i class="pi pi-calendar"></i>
          <select v-model="month" @change="load">
            <option v-for="m in months" :key="m" :value="m">{{ monthLabel(m) }}</option>
          </select>
          <label>{{ $t("ai_usage.month") }}</label>
        </div>
      </div>

      <!-- Итоги месяца -->
      <div class="col-span-12">
        <div class="invoice-stats" :aria-busy="pending || undefined">
          <div v-for="stat in stats" :key="stat.key" class="invoice-stat">
            <span class="invoice-stat-icon" :class="stat.color" aria-hidden="true">
              <i :class="stat.icon"></i>
            </span>
            <span class="min-w-0 flex flex-col">
              <span class="text-xs text-inactive">{{ $t(stat.label) }}</span>
              <b v-if="data" class="invoice-stat-value truncate">{{ stat.value }}</b>
              <span v-else class="skeleton block w-20 h-6 my-0.5"></span>
            </span>
          </div>
        </div>
      </div>

      <div v-if="error" class="col-span-12">
        <div class="form-error" role="alert">
          <i class="pi pi-exclamation-circle mt-0.5" aria-hidden="true"></i>
          <span>{{ error }}</span>
        </div>
      </div>

      <!-- По школам -->
      <section class="col-span-12 xl:col-span-7 flex flex-col gap-3">
        <h4 class="mb-0">{{ $t("ai_usage.by_school") }}</h4>
        <p v-if="data && !data.by_school.length" class="mb-0 text-inactive">{{ $t("ai_usage.empty") }}</p>
        <div v-else-if="data" class="overflow-x-auto" :class="{ 'list-refreshing': pending }">
          <div class="table table-striped table-sm">
            <table>
              <thead>
                <tr>
                  <th>{{ $t("ai_usage.school") }}</th>
                  <th class="text-right">{{ $t("ai_usage.lessons") }}</th>
                  <th class="text-right">{{ $t("ai_usage.requests_col") }}</th>
                  <th class="text-right">{{ $t("ai_usage.cost") }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in data.by_school" :key="row.school_id ?? 'platform'">
                  <td>
                    <span class="flex flex-col min-w-0">
                      <span class="font-medium">{{ row.school_id ? decodeEntities(row.school_name || "") : $t("ai_usage.platform") }}</span>
                      <span v-if="row.school_domain" class="text-xs text-inactive">{{ row.school_domain }}</span>
                    </span>
                  </td>
                  <td class="text-right tabular-nums whitespace-nowrap">
                    {{ row.lessons }}<span v-if="row.lessons_limit" class="text-inactive"> / {{ row.lessons_limit }}</span>
                  </td>
                  <td class="text-right tabular-nums">{{ row.requests }}</td>
                  <td class="text-right tabular-nums font-semibold whitespace-nowrap">{{ money(row.cost) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- По функциям -->
      <section class="col-span-12 xl:col-span-5 flex flex-col gap-3">
        <h4 class="mb-0">{{ $t("ai_usage.by_feature") }}</h4>
        <p v-if="data && !data.by_feature.length" class="mb-0 text-inactive">{{ $t("ai_usage.empty") }}</p>
        <ul v-else-if="data" class="ai-feature-bars" :class="{ 'list-refreshing': pending }">
          <li v-for="row in data.by_feature" :key="row.feature">
            <div class="flex items-baseline justify-between gap-3 text-sm">
              <span class="font-medium">{{ $t("ai_usage.features." + row.feature) }}</span>
              <span class="tabular-nums whitespace-nowrap">
                <b>{{ money(row.cost) }}</b>
                <span class="text-inactive"> · {{ row.requests }}</span>
              </span>
            </div>
            <div class="school-progress ai" aria-hidden="true">
              <div :style="{ width: featureShare(row) + '%' }"></div>
            </div>
          </li>
        </ul>
      </section>

      <p class="col-span-12 mb-0 text-xs text-inactive">{{ $t("ai_usage.prices_note") }}</p>
    </div>
  </div>
</template>

<script setup>
import { decodeEntities } from "~/utils/decodeEntities";

const { t, locale } = useI18n();
const { $axiosPlugin } = useNuxtApp();
const router = useRouter();

const data = ref(null);
const pending = ref(false);
const error = ref("");
const month = ref(new Date().toISOString().slice(0, 7));
const months = computed(() => data.value?.months || [month.value]);

const monthLabel = (m) =>
  new Date(m + "-01T00:00:00").toLocaleDateString(intlLocale(locale.value), { month: "long", year: "numeric" });

// Доллары: мелкие суммы — с четырьмя знаками, чтобы не превращались в $0.00
const money = (value) => {
  const n = Number(value || 0);
  return new Intl.NumberFormat(intlLocale(locale.value), {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: n > 0 && n < 1 ? 4 : 2,
  }).format(n);
};

const stats = computed(() => {
  const total = data.value?.total || {};
  return [
    { key: "cost", label: "ai_usage.total_cost", icon: "pi pi-dollar", color: "text-success", value: money(total.cost) },
    { key: "lessons", label: "ai_usage.total_lessons", icon: "bi bi-stars", color: "text-corp", value: total.lessons ?? 0 },
    { key: "requests", label: "ai_usage.total_requests", icon: "pi pi-bolt", color: "text-warning", value: total.requests ?? 0 },
  ];
});

const featureShare = (row) => {
  const max = Math.max(...(data.value?.by_feature || []).map((r) => Number(r.cost)), 0);
  return max > 0 ? Math.max(2, Math.round((Number(row.cost) / max) * 100)) : 0;
};

const load = async () => {
  pending.value = true;
  error.value = "";
  try {
    const { data: res } = await $axiosPlugin.get("ai_usage/summary", { params: { month: month.value } });
    data.value = res;
    month.value = res.month;
  } catch (err) {
    if (err.response?.status === 403) {
      router.push({ path: "/error", query: { status: 403 } });
      return;
    }
    error.value = err.response?.data?.message || t("an_error_occurred");
  } finally {
    pending.value = false;
  }
};

onMounted(load);

useHead(() => ({
  title: t("ai_usage.title"),
  meta: [{ name: "description", content: "AI usage" }],
}));

definePageMeta({
  layout: "dashboard",
  middleware: ["sanctum:auth"],
});
</script>
