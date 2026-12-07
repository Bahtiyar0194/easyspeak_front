<template>
  <!-- Шаг 2 мастера группы: дата старта, дни и время уроков.
       Один компонент для создания и редактирования (currentGroup) -->
  <div class="custom-grid">
    <div class="col-span-12">
      <div class="form-group-border active">
        <i class="pi pi-calendar"></i>
        <input v-model="startDate" type="date" name="start_date" />
        <label :class="{ 'label-error': errs.start_date }">
          {{ fieldError("start_date") || $t("pages.schedule.start_date") }}
        </label>
      </div>
    </div>

    <!-- Выше «Начать с урока»: от галочки зависит, какие уроки в списке -->
    <div class="col-span-12">
      <label class="custom-radio-checkbox">
        <input
          v-model="allConference"
          type="checkbox"
          name="all_lessons_is_conference"
        />
        <span>{{ $t("pages.lessons.all_lessons_is_conference") }}</span>
      </label>
      <p class="mt-1 mb-0 flex gap-1.5 text-xs text-inactive">
        <i class="pi pi-exclamation-circle mt-0.5 shrink-0" aria-hidden="true"></i>
        <span>{{ $t("pages.lessons.all_lessons_is_conference_hint") }}</span>
      </p>
    </div>

    <!-- С какого урока начинается расписание. После первого прошедшего
         урока группы не меняется — показываем как есть -->
    <div v-if="startLocked" class="col-span-12">
      <p class="mb-0 text-sm">
        <i class="pi pi-flag text-corp text-xs" aria-hidden="true"></i>
        {{ $t("pages.groups.start_lesson.title") }}:
        <b>{{ lockedLabel }}</b>
      </p>
      <p class="mb-0 text-xs text-inactive">
        {{ $t("pages.groups.start_lesson.locked") }}
      </p>
    </div>
    <div v-else-if="lessonOptions.length" class="col-span-12">
      <div class="form-group-border active">
        <i class="pi pi-flag"></i>
        <select v-model="startLessonId" name="start_lesson_id">
          <option value="">{{ $t("pages.groups.start_lesson.from_first") }}</option>
          <optgroup
            v-for="section in lessonOptions"
            :key="section.section_id"
            :label="section.section_name"
          >
            <option
              v-for="lesson in section.lessons"
              :key="lesson.lesson_id"
              :value="String(lesson.lesson_id)"
            >
              {{ lesson.number }}. {{ lesson.lesson_name }}
            </option>
          </optgroup>
        </select>
        <label :class="{ 'label-error': errs.start_lesson_id }">
          {{ fieldError("start_lesson_id") || $t("pages.groups.start_lesson.question") }}
        </label>
      </div>
      <p v-if="startLessonId" class="mt-1 mb-0 text-xs text-inactive">
        <i class="pi pi-info-circle" aria-hidden="true"></i>
        {{ $t("pages.groups.start_lesson.hint", { count: skippedCount }) }}
      </p>
    </div>

    <!-- Дни недели — кнопками -->
    <div class="col-span-12">
      <p class="mb-2 font-medium" :class="{ 'text-danger': errs.selected_day }">
        {{
          errs.selected_day
            ? $t("pages.schedule.select_lesson_days")
            : $t("pages.schedule.lesson_days")
        }}
      </p>
      <div class="day-chips" role="group" :aria-label="$t('pages.schedule.lesson_days')">
        <button
          v-for="day in days"
          :key="day.id"
          type="button"
          class="day-chip"
          :class="{ active: day.selected }"
          :aria-pressed="day.selected"
          :title="day.name"
          @click="toggleDay(day)"
        >
          {{ shortDay(day.id) }}
        </button>
      </div>
    </div>

    <!-- Время — только у выбранных дней -->
    <div v-if="chosenDays.length" class="col-span-12">
      <div class="flex flex-col gap-2">
        <div
          v-for="day in chosenDays"
          :key="day.id"
          class="flex items-center gap-3"
        >
          <span class="w-28 shrink-0 text-sm font-medium capitalize">{{ day.name }}</span>
          <div class="form-group-border active flex-1">
            <i class="pi pi-clock"></i>
            <input type="time" v-model="day.start_time" />
            <label
              :class="{ 'label-error': errs.start_time && !day.start_time }"
            >
              {{
                errs.start_time && !day.start_time
                  ? fieldError("start_time")
                  : $t("pages.schedule.start_time")
              }}
            </label>
          </div>
        </div>

        <button
          v-if="chosenDays.length > 1 && firstTime"
          type="button"
          class="btn btn-sm btn-light w-fit"
          @click="sameTimeForAll"
        >
          <i class="pi pi-clone" aria-hidden="true"></i>
          {{ $t("pages.groups.same_time_for_all", { time: firstTime }) }}
        </button>
      </div>
    </div>

    <!-- Предпросмотр: сколько в неделю и когда первый урок -->
    <div v-if="preview" class="col-span-12">
      <div class="move-summary">
        <p class="mb-0">
          <i class="pi pi-calendar-clock text-corp text-xs" aria-hidden="true"></i>
          {{ $t("pages.groups.lessons_per_week", { count: chosenDays.length }) }}
          <template v-if="preview.first">
            · {{ $t("pages.groups.first_lesson") }}: <b>{{ preview.first }}</b>
          </template>
        </p>
      </div>
    </div>

    <!-- Редактирование: что делать с уже составленным расписанием -->
    <div v-if="isEdit" class="col-span-12">
      <p class="mb-2 font-medium">{{ $t("pages.schedule.options") }}</p>
      <div class="flex flex-col gap-2">
        <label class="choice-card" :class="{ active: scheduleOption === 'only_future' }">
          <input v-model="scheduleOption" type="radio" value="only_future" name="schedule_option" />
          <span class="flex flex-col gap-0.5">
            <b>{{ $t("pages.schedule.only_future.title") }}</b>
            <span class="text-xs text-inactive">{{ $t("pages.schedule.only_future.description") }}</span>
          </span>
        </label>
        <label
          class="choice-card danger"
          :class="{ active: scheduleOption === 'new_schedule' }"
        >
          <input v-model="scheduleOption" type="radio" value="new_schedule" name="schedule_option" />
          <span class="flex flex-col gap-0.5">
            <b>{{ $t("pages.schedule.new_schedule.title") }}</b>
            <span class="text-xs text-inactive">{{ $t("pages.schedule.new_schedule.description") }}</span>
          </span>
        </label>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  errors: { type: Object, required: true },
  selectedDays: { type: Object, required: true },
  // Редактирование: данные группы; при создании — нет
  currentGroup: { type: Object, required: false, default: null },
  // Уроки уровня с шага 1 — для «Начать с урока»
  levelLessons: { type: Object, required: false, default: null },
});

const { t, locale } = useI18n();
const intlLocale = computed(() => String(locale.value || "ru").split("-")[0]);

// Шаги мастера получают ref внутри объекта (v-bind="step.props") — разворачиваем
const errs = computed(() => unref(props.errors) || {});
const days = computed(() => unref(props.selectedDays) || []);
const group = computed(() => unref(props.currentGroup) || null);
const isEdit = computed(() => Boolean(group.value?.group_id));

const startDate = ref("");
const scheduleOption = ref("only_future");
const allConference = ref(false);

const startLessonId = ref("");

watch(
  group,
  (g) => {
    if (!g?.group_id) return;
    startDate.value = g.start_date || "";
    allConference.value = g.all_lessons_is_conference === 1;
    scheduleOption.value = "only_future";
    startLessonId.value = g.start_lesson_id ? String(g.start_lesson_id) : "";
  },
  { immediate: true },
);

// ===== «Начать с урока» =====
const lessons = computed(() => unref(props.levelLessons) || []);
const startLocked = computed(() => isEdit.value && group.value?.start_lesson_locked === true);
const lockedLabel = computed(() => {
  const s = group.value?.start_lesson;
  return s ? `${s.section_name} · ${s.lesson_name}` : t("pages.groups.start_lesson.from_first");
});

// В расписание попадают только уроки с учителем, если не отмечено «все
// уроки — конференции», — их и предлагаем. Сгруппированы по разделам
const lessonOptions = computed(() => {
  const sections = [];
  let number = 0;
  for (const lesson of lessons.value) {
    number++;
    if (!allConference.value && !lesson.is_conference) continue;
    let section = sections[sections.length - 1];
    if (!section || section.section_id !== lesson.section_id) {
      section = { section_id: lesson.section_id, section_name: lesson.section_name, lessons: [] };
      sections.push(section);
    }
    section.lessons.push({ ...lesson, number });
  }
  return sections;
});

// Выбранного урока нет среди вариантов (сменили уровень или сняли «все
// уроки — конференции») — с первого урока
watch(lessonOptions, (sections) => {
  // Список ещё не загружен — выбор не трогаем
  if (!startLessonId.value || !lessons.value.length) return;
  const exists = sections.some((s) =>
    s.lessons.some((l) => String(l.lesson_id) === startLessonId.value),
  );
  if (!exists) startLessonId.value = "";
});

// Мастер создания закрыли (список уроков очищен) — новая группа с первого урока
watch(lessons, (list) => {
  if (!list.length && !isEdit.value) startLessonId.value = "";
});

// Сколько уроков уровня останется до стартового — их не будет в расписании
const skippedCount = computed(() => {
  const index = lessons.value.findIndex((l) => String(l.lesson_id) === startLessonId.value);
  if (index <= 0) return 0;
  return lessons.value
    .slice(0, index)
    .filter((l) => allConference.value || l.is_conference).length;
});

const chosenDays = computed(() => days.value.filter((d) => d.selected));
const firstTime = computed(() => chosenDays.value.find((d) => d.start_time)?.start_time || "");

const toggleDay = (day) => {
  day.selected = !day.selected;
  // Новый день — подставляем время уже выбранных, чтобы не вводить заново
  if (day.selected && !day.start_time && firstTime.value) day.start_time = firstTime.value;
};

const sameTimeForAll = () => {
  for (const day of chosenDays.value) day.start_time = firstTime.value;
};

// id дня: 1 — понедельник … 7 — воскресенье. 1 января 2024 — понедельник
const dayDate = (id) => new Date(2024, 0, id);
const shortDay = (id) => {
  const s = dayDate(id).toLocaleDateString(intlLocale.value, { weekday: "short" });
  return s.charAt(0).toUpperCase() + s.slice(1).replace(".", "");
};

// Первый урок: ближайший выбранный день начиная с даты старта
const preview = computed(() => {
  if (!chosenDays.value.length) return null;
  let first = "";
  if (startDate.value) {
    const start = new Date(`${startDate.value}T00:00:00`);
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const iso = d.getDay() === 0 ? 7 : d.getDay();
      const day = chosenDays.value.find((x) => x.id === iso);
      if (day) {
        const label = d.toLocaleDateString(intlLocale.value, {
          weekday: "short",
          day: "numeric",
          month: "long",
        });
        first = day.start_time ? `${label}, ${day.start_time}` : label;
        break;
      }
    }
  }
  return { first };
});

const fieldError = (name) => {
  const value = errs.value?.[name];
  if (!value) return "";
  return Array.isArray(value) ? value[0] : String(value);
};
</script>
