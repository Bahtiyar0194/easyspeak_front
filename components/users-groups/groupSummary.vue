<template>
  <div class="flex flex-col gap-4">
    <!-- Один ряд: слева сводка / журнал, справа сколько уроков и период.
         На узком экране период переносится на свою строку -->
    <div class="flex flex-wrap items-center gap-3">
      <div class="btn-group" role="tablist">
        <button
          v-for="v in VIEWS"
          :key="v"
          type="button"
          role="tab"
          class="btn btn-sm"
          :class="view === v ? 'btn-primary' : 'btn-light'"
          :aria-selected="view === v"
          @click="view = v"
        >
          <i :class="v === 'summary' ? 'pi pi-chart-bar' : 'pi pi-table'" aria-hidden="true"></i>
          {{ $t("pages.groups.performance.views." + v) }}
        </button>
      </div>

      <p v-if="data" class="mb-0 text-sm text-inactive sm:ml-auto">
        {{ $t("pages.groups.performance.held", { n: data.held }) }}
      </p>

      <!-- Обе таблицы одним файлом: лист «Сводка» и лист «Журнал» -->
      <button
        v-if="data?.learners.length"
        type="button"
        class="btn btn-light btn-sm"
        :class="{ loading: exporting }"
        :disabled="exporting"
        @click="exportExcel()"
      >
        <i class="bi bi-file-earmark-excel text-success" aria-hidden="true"></i>
        {{ $t("export_to_xlsx") }}
      </button>

      <div
        class="form-group-border select active label-active w-full sm:w-64"
        :class="{ 'sm:ml-auto': !data }"
      >
        <i class="pi pi-calendar" aria-hidden="true"></i>
        <select v-model="period" @change="load()">
          <option v-for="p in PERIODS" :key="p" :value="p">
            {{ $t("pages.groups.performance.period." + p) }}
          </option>
        </select>
        <label>{{ $t("pages.groups.performance.period.title") }}</label>
      </div>
    </div>

    <template v-if="data">
      <p v-if="!data.learners.length" class="mb-0 text-inactive">
        {{ $t("pages.groups.performance.no_learners") }}
      </p>

      <!-- Журнал: имена закреплены слева, уроки — сверху, как в ведомости оплат -->
      <template v-else-if="view === 'journal'">
        <p v-if="!data.lessons.length" class="mb-0 text-inactive">
          {{ $t("pages.groups.performance.no_lessons") }}
        </p>
        <div v-else class="payments-matrix-wrap" :class="{ 'opacity-60': pending }">
          <table class="payments-matrix">
            <thead>
              <tr>
                <th class="pm-name">{{ $t("pages.groups.performance.cols.learner") }}</th>
                <th v-for="lesson in data.lessons" :key="lesson.conference_id" class="pm-lesson">
                  <span class="pm-date">{{ formatDate(lesson.start_time) }}</span>
                  <span class="pm-lesson-name" :title="lesson.lesson_name">{{ lesson.lesson_name }}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="learner in sorted" :key="learner.user_id">
                <td class="pm-name">
                  <div class="flex items-center gap-2 min-w-0">
                    <userAvatar
                      :padding="0.5"
                      :className="'w-6 h-6 text-[9px] shrink-0'"
                      :user="learner"
                    />
                    <span class="truncate">{{ learner.last_name }} {{ learner.first_name }}</span>
                  </div>
                </td>
                <td v-for="lesson in data.lessons" :key="lesson.conference_id">
                  <!-- Урок до вступления в группу -->
                  <span v-if="!learner.cells[lesson.conference_id]" class="text-inactive" :title="$t('pages.groups.performance.before_join')">—</span>
                  <button
                    v-else
                    type="button"
                    class="jr-cell"
                    :class="learner.cells[lesson.conference_id].attended ? 'present' : 'absent'"
                    :title="cellTitle(learner.cells[lesson.conference_id])"
                    @click="emit('openLearner', learner, lesson.lesson_id)"
                  >
                    <i
                      :class="learner.cells[lesson.conference_id].attended ? 'pi pi-check' : 'pi pi-times'"
                      aria-hidden="true"
                    ></i>
                    <span
                      v-if="learner.cells[lesson.conference_id].avg_result !== null"
                      class="jr-result"
                      :class="level(learner.cells[lesson.conference_id].avg_result, 70, 50)"
                      >{{ learner.cells[lesson.conference_id].avg_result }}%</span
                    >
                    <span v-else-if="learner.cells[lesson.conference_id].tasks_total" class="jr-result none">0/{{ learner.cells[lesson.conference_id].tasks_total }}</span>
                    <span v-if="learner.cells[lesson.conference_id].tasks_pending" class="jr-pending" aria-hidden="true"></span>
                  </button>
                </td>
              </tr>
            </tbody>
            <!-- Итог по уроку: сколько учеников было и средний результат -->
            <tfoot>
              <tr class="jr-total">
                <td class="pm-name">{{ $t("pages.groups.performance.total.row") }}</td>
                <td v-for="lesson in data.lessons" :key="lesson.conference_id">
                  <template v-if="lessonTotals[lesson.conference_id].eligible">
                    <span class="block text-xs font-semibold tabular-nums whitespace-nowrap">
                      {{ lessonTotals[lesson.conference_id].present }} / {{ lessonTotals[lesson.conference_id].eligible }}
                    </span>
                    <span
                      v-if="lessonTotals[lesson.conference_id].avg !== null"
                      class="jr-result"
                      :class="level(lessonTotals[lesson.conference_id].avg, 70, 50)"
                      >{{ lessonTotals[lesson.conference_id].avg }}%</span
                    >
                  </template>
                  <span v-else class="text-inactive">—</span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </template>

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
          <!-- Итог по группе -->
          <tfoot>
            <tr class="perf-total">
              <td>{{ $t("pages.groups.performance.total.row") }}</td>
              <td>
                <template v-if="totals.attendance !== null">
                  <span class="perf-chip" :class="level(totals.attendance, 80, 60)">{{ totals.attendance }}%</span>
                  <span class="perf-sub">{{ totals.attended }} / {{ totals.held }}</span>
                </template>
                <span v-else class="text-inactive">—</span>
              </td>
              <td>
                <span class="perf-sub !mt-0" :class="{ 'text-danger font-semibold': totals.atRisk }">
                  {{ $t("pages.groups.performance.total.at_risk", { n: totals.atRisk }) }}
                </span>
              </td>
              <td>
                <span class="whitespace-nowrap">{{ totals.tasksDone }} / {{ totals.tasksTotal }}</span>
                <span v-if="totals.tasksPending" class="perf-sub">
                  {{ $t("pages.groups.performance.pending", { n: totals.tasksPending }) }}
                </span>
              </td>
              <td>
                <span
                  v-if="totals.avgResult !== null"
                  class="perf-chip"
                  :class="level(totals.avgResult, 70, 50)"
                  >{{ totals.avgResult }}%</span
                >
                <span v-else class="text-inactive">—</span>
              </td>
              <td>
                <div class="flex items-center gap-2 min-w-[7rem]">
                  <div class="perf-bar">
                    <div :style="{ width: totals.program + '%' }"></div>
                  </div>
                  <span class="text-xs tabular-nums">{{ totals.program }}%</span>
                </div>
              </td>
              <td class="whitespace-nowrap">
                <span class="perf-sub !mt-0">
                  {{ $t("pages.groups.performance.total.active", { n: totals.active, total: totals.learners }) }}
                </span>
              </td>
              <td v-if="data.show_payments" class="tabular-nums">{{ totals.paidAhead }}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <!-- Что значат цвета -->
      <div v-if="data.learners.length && view === 'journal' && data.lessons.length" class="perf-legend">
        <span><i class="pi pi-check text-success"></i>{{ $t("pages.groups.performance.legend.present") }}</span>
        <span><i class="pi pi-times text-danger"></i>{{ $t("pages.groups.performance.legend.absent") }}</span>
        <span><i class="jr-pending static"></i>{{ $t("pages.groups.performance.legend.pending") }}</span>
        <span class="text-inactive">{{ $t("pages.groups.performance.legend.journal_hint") }}</span>
      </div>
      <div v-else-if="data.learners.length && view === 'summary'" class="perf-legend">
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
  // Для заголовка и имени файла выгрузки
  groupName: { type: String, default: "" },
});
// pending — окно показывает свой индикатор загрузки
const emit = defineEmits(["openLearner", "pending"]);

const { $axiosPlugin } = useNuxtApp();
const { t, locale } = useI18n();

const PERIODS = ["all", "month", "quarter"];
const VIEWS = ["summary", "journal"];
const view = ref("summary");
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

// ---------- Итог по группе ----------
const avg = (values) => {
  const list = values.filter((v) => v !== null && v !== undefined);
  return list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null;
};

// Сводка: посещаемость — по всем визитам (а не среднее процентов), результат и
// программа — среднее по ученикам, «в зоне риска» — 2+ пропуска подряд
const totals = computed(() => {
  const learners = data.value?.learners || [];
  const sum = (key) => learners.reduce((acc, l) => acc + (l[key] || 0), 0);
  const held = sum("held");
  const attended = sum("attended");
  return {
    learners: learners.length,
    held,
    attended,
    attendance: held ? Math.round((attended / held) * 100) : null,
    atRisk: learners.filter((l) => l.held && l.missed_in_row >= 2).length,
    tasksDone: sum("tasks_done"),
    tasksTotal: sum("tasks_total"),
    tasksPending: sum("tasks_pending"),
    avgResult: avg(learners.map((l) => l.avg_result)),
    program: avg(learners.map((l) => l.program_percent)) ?? 0,
    active: learners.filter((l) => l.last_activity && daysAgo(l.last_activity) <= STALE_DAYS).length,
    paidAhead: sum("paid_ahead"),
  };
});

// Журнал: по каждому уроку — сколько было из тех, кто уже был в группе,
// и средний результат тех, кто сдавал задания
const lessonTotals = computed(() => {
  const out = {};
  const learners = data.value?.learners || [];
  for (const lesson of data.value?.lessons || []) {
    const cells = learners.map((l) => l.cells[lesson.conference_id]).filter(Boolean);
    out[lesson.conference_id] = {
      eligible: cells.length,
      present: cells.filter((c) => c.attended).length,
      avg: avg(cells.map((c) => c.avg_result)),
    };
  }
  return out;
});

// Хорошо / внимание / плохо по порогам
const level = (value, good, warn) => (value >= good ? "good" : value >= warn ? "warn" : "bad");

const parseDate = (value) => new Date(String(value).replace(" ", "T"));

const dateLocale = () => (locale.value === "kk" ? "kk-KZ" : "ru-RU");

// Шапка журнала: «13.11»
const formatDate = (value) =>
  parseDate(value).toLocaleDateString(dateLocale(), { day: "2-digit", month: "2-digit" });

const formatDateTime = (value) =>
  parseDate(value).toLocaleString(dateLocale(), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

// Подсказка клетки: был ли, задания, проверка, результат
const cellTitle = (cell) => {
  const parts = [
    t(cell.attended ? "pages.groups.performance.legend.present" : "pages.groups.performance.legend.absent"),
  ];
  if (cell.tasks_total) {
    parts.push(t("pages.groups.performance.cell_tasks", { done: cell.tasks_done, total: cell.tasks_total }));
  }
  if (cell.tasks_pending) parts.push(t("pages.groups.performance.pending", { n: cell.tasks_pending }));
  if (cell.avg_result !== null) {
    parts.push(t("pages.groups.performance.cols.avg") + ": " + cell.avg_result + "%");
  }
  return parts.join(" · ");
};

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
  return parseDate(value).toLocaleDateString(dateLocale());
};

const periodRange = () => {
  if (period.value === "all") return {};
  const from = new Date();
  from.setDate(from.getDate() - (period.value === "month" ? 30 : 90));
  const pad = (n) => String(n).padStart(2, "0");
  return { from: `${from.getFullYear()}-${pad(from.getMonth() + 1)}-${pad(from.getDate())}` };
};

watch(pending, (value) => emit("pending", value));

// ---------- Выгрузка в Excel ----------
const exporting = ref(false);

// Текст клетки журнала: «✓ 92%», «✗ 0/4», «—» (до вступления в группу)
const journalText = (cell) => {
  if (!cell) return "—";
  let text = cell.attended ? "✓" : "✗";
  if (cell.avg_result !== null) text += ` ${cell.avg_result}%`;
  else if (cell.tasks_total) text += ` 0/${cell.tasks_total}`;
  if (cell.tasks_pending) text += " *";
  return text;
};

// Цвета Excel — те же, что на экране (зелёный / жёлтый / красный)
const XL = {
  good: { fill: "FFDCFCE7", font: "FF15803D" },
  warn: { fill: "FFFEF3C7", font: "FFB45309" },
  bad: { fill: "FFFEE2E2", font: "FFB91C1C" },
  head: "FFF1F5F9",
  border: "FFE2E8F0",
  muted: "FF94A3B8",
};

const paint = (cell, tone) => {
  if (!tone) return;
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: XL[tone].fill } };
  cell.font = { ...(cell.font || {}), color: { argb: XL[tone].font }, bold: true };
};

// Шапка листа: название группы, период, строка заголовков таблицы
// Итоговая строка листа: жирная, на подложке шапки, черта сверху
const styleTotal = (row) => {
  row.font = { bold: true };
  row.eachCell({ includeEmpty: true }, (cell) => {
    if (!cell.fill) {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: XL.head } };
    }
    cell.border = { top: { style: "medium", color: { argb: XL.border } } };
  });
};

const sheetHead = (sheet, columns, titles) => {
  sheet.addRow([titles[0]]).font = { bold: true, size: 14 };
  sheet.addRow([titles[1]]).font = { color: { argb: XL.muted } };
  sheet.addRow([]);
  const row = sheet.addRow(columns);
  row.font = { bold: true };
  row.alignment = { vertical: "middle", wrapText: true };
  row.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: XL.head } };
    cell.border = { bottom: { style: "thin", color: { argb: XL.border } } };
  });
  // Имена и заголовки остаются на месте при прокрутке
  sheet.views = [{ state: "frozen", xSplit: 1, ySplit: 4 }];
};

const exportExcel = async () => {
  if (!data.value) return;
  exporting.value = true;
  try {
    // Библиотека большая — грузим только при выгрузке
    const ExcelJS = (await import("exceljs")).default;
    const p = (key, params) => t("pages.groups.performance." + key, params);
    const titles = [
      props.groupName,
      p("period.title") + ": " + p("period." + period.value) + " · " + p("held", { n: data.value.held }),
    ];
    const learners = sorted.value;
    const percent = (value) => (value === null || value === undefined ? null : value / 100);
    const book = new ExcelJS.Workbook();

    // ----- Лист «Сводка»: числа — числами, проценты — в формате 0% -----
    const summary = book.addWorksheet(p("views.summary"));
    const columns = [
      p("cols.learner"),
      p("cols.attendance"),
      p("excel.attended"),
      p("excel.held"),
      p("cols.missed"),
      p("excel.tasks_done"),
      p("excel.tasks_total"),
      p("excel.tasks_pending"),
      p("cols.avg"),
      p("cols.program"),
      p("cols.last"),
    ];
    if (data.value.show_payments) columns.push(p("cols.paid"));
    sheetHead(summary, columns, titles);
    summary.columns = columns.map((_, i) => ({ width: i === 0 ? 30 : i === 10 ? 20 : 14 }));

    learners.forEach((l) => {
      const values = [
        `${l.last_name} ${l.first_name}`,
        l.held ? percent(l.attendance_percent) : null,
        l.attended,
        l.held,
        l.held ? l.missed_in_row : null,
        l.tasks_done,
        l.tasks_total,
        l.tasks_pending,
        percent(l.avg_result),
        percent(l.program_percent),
        // Текстом «04.12.2026, 11:40» — без сдвига часового пояса
        l.last_activity ? formatDateTime(l.last_activity) : p("never"),
      ];
      if (data.value.show_payments) values.push(l.paid_ahead);
      const row = summary.addRow(values);

      [2, 9, 10].forEach((col) => (row.getCell(col).numFmt = "0%"));
      if (l.held) {
        paint(row.getCell(2), level(l.attendance_percent, 80, 60));
        paint(row.getCell(5), l.missed_in_row >= 2 ? "bad" : l.missed_in_row === 1 ? "warn" : "good");
      }
      if (l.avg_result !== null) paint(row.getCell(9), level(l.avg_result, 70, 50));
      if (!l.last_activity || daysAgo(l.last_activity) > STALE_DAYS) {
        row.getCell(11).font = { color: { argb: XL.bad.font } };
      }
      if (data.value.show_payments && l.paid_ahead === 0) {
        row.getCell(12).font = { color: { argb: XL.bad.font }, bold: true };
      }
    });

    // Итог по группе
    const tt = totals.value;
    const totalValues = [
      p("total.row"),
      percent(tt.attendance),
      tt.attended,
      tt.held,
      p("total.at_risk", { n: tt.atRisk }),
      tt.tasksDone,
      tt.tasksTotal,
      tt.tasksPending,
      percent(tt.avgResult),
      percent(tt.program),
      p("total.active", { n: tt.active, total: tt.learners }),
    ];
    if (data.value.show_payments) totalValues.push(tt.paidAhead);
    const totalRow = summary.addRow(totalValues);
    [2, 9, 10].forEach((col) => (totalRow.getCell(col).numFmt = "0%"));
    if (tt.attendance !== null) paint(totalRow.getCell(2), level(tt.attendance, 80, 60));
    if (tt.avgResult !== null) paint(totalRow.getCell(9), level(tt.avgResult, 70, 50));
    styleTotal(totalRow);

    // ----- Лист «Журнал»: ученики × уроки -----
    const journal = book.addWorksheet(p("views.journal"));
    sheetHead(
      journal,
      [
        p("cols.learner"),
        ...data.value.lessons.map((lesson) => `${formatDate(lesson.start_time)}\n${lesson.lesson_name}`),
      ],
      titles,
    );
    journal.getRow(4).height = 32;
    journal.columns = [{ width: 30 }, ...data.value.lessons.map(() => ({ width: 14 }))];

    learners.forEach((l) => {
      const row = journal.addRow([
        `${l.last_name} ${l.first_name}`,
        ...data.value.lessons.map((lesson) => journalText(l.cells[lesson.conference_id])),
      ]);
      data.value.lessons.forEach((lesson, i) => {
        const cell = row.getCell(i + 2);
        const value = l.cells[lesson.conference_id];
        cell.alignment = { horizontal: "center" };
        if (!value) {
          cell.font = { color: { argb: XL.muted } };
        } else if (value.avg_result !== null) {
          // Есть результат — цвет по результату, как на экране
          paint(cell, level(value.avg_result, 70, 50));
        } else if (!value.attended) {
          paint(cell, "bad");
        } else {
          cell.font = { color: { argb: XL.good.font }, bold: true };
        }
      });
    });

    // Итог по уроку: «8 / 10 · 75%»
    const journalTotal = journal.addRow([
      p("total.row"),
      ...data.value.lessons.map((lesson) => {
        const lt = lessonTotals.value[lesson.conference_id];
        if (!lt.eligible) return "—";
        return `${lt.present} / ${lt.eligible}` + (lt.avg !== null ? ` · ${lt.avg}%` : "");
      }),
    ]);
    data.value.lessons.forEach((lesson, i) => {
      const lt = lessonTotals.value[lesson.conference_id];
      const cell = journalTotal.getCell(i + 2);
      cell.alignment = { horizontal: "center" };
      if (lt.avg !== null) paint(cell, level(lt.avg, 70, 50));
    });
    styleTotal(journalTotal);

    journal.addRow([]);
    journal.addRow([p("excel.journal_legend")]).font = { color: { argb: XL.muted }, italic: true };

    const today = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const stamp = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    // Символы, которых не бывает в именах файлов
    const name = `${props.groupName} — ${p("title")} — ${stamp}`.replace(/[\\/:*?"<>|]+/g, " ").trim();

    const buffer = await book.xlsx.writeBuffer();
    const url = URL.createObjectURL(
      new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = name + ".xlsx";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    exporting.value = false;
  }
};

// Номер запроса: ответ по прошлой группе, пришедший позже, не перезапишет текущую
let requestId = 0;

const load = async () => {
  const id = ++requestId;
  pending.value = true;
  try {
    const response = await $axiosPlugin.get("groups/summary/" + props.groupId, {
      params: periodRange(),
    });
    if (id !== requestId) return;
    data.value = response.data;
  } catch (e) {
    if (id !== requestId) return;
    data.value = data.value || { held: 0, show_payments: false, learners: [] };
  } finally {
    if (id === requestId) pending.value = false;
  }
};

onMounted(load);

// Окно не уничтожает содержимое при закрытии — компонент живёт дальше.
// Открыли другую группу: сбрасываем данные прошлой и грузим заново
watch(
  () => props.groupId,
  () => {
    data.value = null;
    load();
  },
);
</script>
