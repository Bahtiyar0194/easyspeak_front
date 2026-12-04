<template>
  <div class="flex flex-col gap-4">
    <!-- Период и сколько уроков в него попало -->
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div class="form-group-border select active label-active w-full sm:w-64">
        <i class="pi pi-calendar" aria-hidden="true"></i>
        <select v-model="period" @change="load()">
          <option v-for="p in PERIODS" :key="p" :value="p">
            {{ $t("pages.groups.performance.period." + p) }}
          </option>
        </select>
        <label>{{ $t("pages.groups.performance.period.title") }}</label>
      </div>
      <p v-if="data" class="mb-0 text-sm text-inactive">
        {{ $t("pages.groups.performance.held", { n: data.held }) }}
      </p>
    </div>

    <template v-if="data">
      <p v-if="!data.learners.length" class="mb-0 text-inactive">
        {{ $t("pages.groups.performance.no_learners") }}
      </p>

      <div
        v-else
        class="table table-sm selectable perf-table"
        :class="{ 'opacity-60': pending }"
      >
        <table>
          <thead>
            <tr>
              <sortTableHead
                v-for="head in heads"
                :key="head.keyName"
                :title="head.title"
                :keyName="head.keyName"
                :sortKey="sortKey"
                :sortDirection="sortDirection"
                :sortType="head.sortType"
                :sortHandler="() => {}"
                @update:sortKey="(v) => (sortKey = v)"
                @update:sortDirection="(v) => (sortDirection = v)"
              />
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="learner in sorted"
              :key="learner.user_id"
              :title="$t('pages.education-program.get_grade')"
              @click="emit('openLearner', learner)"
            >
              <td>
                <div class="flex items-center gap-2 min-w-0">
                  <userAvatar
                    :padding="0.5"
                    :className="'w-7 h-7 text-[10px] shrink-0'"
                    :user="learner"
                  />
                  <span class="font-medium whitespace-nowrap"
                    >{{ learner.last_name }} {{ learner.first_name }}</span
                  >
                </div>
              </td>

              <td>
                <template v-if="learner.held">
                  <span class="perf-chip" :class="level(learner.attendance_percent, 80, 60)"
                    >{{ learner.attendance_percent }}%</span
                  >
                  <span class="perf-sub">{{ learner.attended }} / {{ learner.held }}</span>
                </template>
                <span v-else class="text-inactive">—</span>
              </td>

              <td>
                <span
                  v-if="learner.held"
                  class="perf-chip"
                  :class="learner.missed_in_row >= 2 ? 'bad' : learner.missed_in_row === 1 ? 'warn' : 'good'"
                  >{{ learner.missed_in_row }}</span
                >
                <span v-else class="text-inactive">—</span>
              </td>

              <td>
                <template v-if="learner.tasks_total">
                  <span class="whitespace-nowrap"
                    >{{ learner.tasks_done }} / {{ learner.tasks_total }}</span
                  >
                  <span v-if="learner.tasks_pending" class="perf-sub">
                    {{ $t("pages.groups.performance.pending", { n: learner.tasks_pending }) }}
                  </span>
                </template>
                <span v-else class="text-inactive">—</span>
              </td>

              <td>
                <span
                  v-if="learner.avg_result !== null"
                  class="perf-chip"
                  :class="level(learner.avg_result, 70, 50)"
                  >{{ learner.avg_result }}%</span
                >
                <span v-else class="text-inactive">—</span>
              </td>

              <td>
                <div class="flex items-center gap-2 min-w-[7rem]">
                  <div class="perf-bar">
                    <div :style="{ width: learner.program_percent + '%' }"></div>
                  </div>
                  <span class="text-xs tabular-nums">{{ learner.program_percent }}%</span>
                </div>
              </td>

              <td class="whitespace-nowrap">
                <span
                  v-if="learner.last_activity"
                  :class="{ 'text-danger': daysAgo(learner.last_activity) > STALE_DAYS }"
                  >{{ formatActivity(learner.last_activity) }}</span
                >
                <span v-else class="text-danger">{{ $t("pages.groups.performance.never") }}</span>
              </td>

              <td v-if="data.show_payments" class="tabular-nums">
                <span :class="{ 'text-danger font-semibold': learner.paid_ahead === 0 }">{{
                  learner.paid_ahead
                }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Что значат цвета -->
      <div v-if="data.learners.length" class="perf-legend">
        <span><i class="perf-dot good"></i>{{ $t("pages.groups.performance.legend.good") }}</span>
        <span><i class="perf-dot warn"></i>{{ $t("pages.groups.performance.legend.warn") }}</span>
        <span><i class="perf-dot bad"></i>{{ $t("pages.groups.performance.legend.bad") }}</span>
        <span class="text-inactive">{{ $t("pages.groups.performance.legend.hint") }}</span>
      </div>
    </template>
  </div>
</template>

<script setup>
import userAvatar from "../ui/userAvatar.vue";
import sortTableHead from "../ui/sortTableHead.vue";

const props = defineProps({
  groupId: { type: [Number, String], required: true },
});
// pending — окно показывает свой индикатор загрузки
const emit = defineEmits(["openLearner", "pending"]);

const { $axiosPlugin } = useNuxtApp();
const { t, locale } = useI18n();

const PERIODS = ["all", "month", "quarter"];
// Не заходил дольше — подсвечиваем
const STALE_DAYS = 14;

const period = ref("all");
const data = ref(null);
const pending = ref(false);
const sortKey = ref("name");
const sortDirection = ref("asc");

const heads = computed(() => {
  const list = [
    { keyName: "name", title: t("pages.groups.performance.cols.learner") },
    { keyName: "attendance_percent", title: t("pages.groups.performance.cols.attendance"), sortType: "numeric" },
    { keyName: "missed_in_row", title: t("pages.groups.performance.cols.missed"), sortType: "numeric" },
    { keyName: "tasks_done", title: t("pages.groups.performance.cols.tasks"), sortType: "numeric" },
    { keyName: "avg_result", title: t("pages.groups.performance.cols.avg"), sortType: "numeric" },
    { keyName: "program_percent", title: t("pages.groups.performance.cols.program"), sortType: "numeric" },
    { keyName: "last_activity", title: t("pages.groups.performance.cols.last"), sortType: "numeric" },
  ];
  if (data.value?.show_payments) {
    list.push({ keyName: "paid_ahead", title: t("pages.groups.performance.cols.paid"), sortType: "numeric" });
  }
  return list;
});

// Пустые значения (нет уроков, ничего не сдано) — всегда в конце
const sorted = computed(() => {
  const list = [...(data.value?.learners || [])];
  const dir = sortDirection.value === "asc" ? 1 : -1;
  const value = (l) =>
    sortKey.value === "name"
      ? `${l.last_name} ${l.first_name}`.toLowerCase()
      : l[sortKey.value];
  return list.sort((a, b) => {
    const x = value(a);
    const y = value(b);
    if (x === null || x === undefined) return 1;
    if (y === null || y === undefined) return -1;
    if (typeof x === "string") return x.localeCompare(y, locale.value) * dir;
    return (x - y) * dir;
  });
});

// Хорошо / внимание / плохо по порогам
const level = (value, good, warn) => (value >= good ? "good" : value >= warn ? "warn" : "bad");

const parseDate = (value) => new Date(String(value).replace(" ", "T"));

const daysAgo = (value) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const day = parseDate(value);
  day.setHours(0, 0, 0, 0);
  return Math.round((start - day) / 86400000);
};

const formatActivity = (value) => {
  const days = daysAgo(value);
  if (days <= 0) return t("pages.groups.performance.today");
  if (days === 1) return t("pages.groups.performance.yesterday");
  return parseDate(value).toLocaleDateString(locale.value === "kk" ? "kk-KZ" : "ru-RU");
};

const periodRange = () => {
  if (period.value === "all") return {};
  const from = new Date();
  from.setDate(from.getDate() - (period.value === "month" ? 30 : 90));
  const pad = (n) => String(n).padStart(2, "0");
  return { from: `${from.getFullYear()}-${pad(from.getMonth() + 1)}-${pad(from.getDate())}` };
};

watch(pending, (value) => emit("pending", value));

const load = async () => {
  pending.value = true;
  try {
    const response = await $axiosPlugin.get("groups/summary/" + props.groupId, {
      params: periodRange(),
    });
    data.value = response.data;
  } catch (e) {
    data.value = data.value || { held: 0, show_payments: false, learners: [] };
  } finally {
    pending.value = false;
  }
};

onMounted(load);
</script>
