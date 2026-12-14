<template>
  <!-- Урок с ИИ: бриф → план (методист правит) → создание черновика.
       Сервер: AiLessonController (ai_lesson/*) -->
  <modal
    :show="show"
    :onClose="() => close()"
    :className="'modal-4xl'"
    :showLoader="pending"
    :showPendingText="true"
    :pendingText="pendingText"
    :closeOnClickSelf="false"
  >
    <template v-slot:header_content>
      <div class="flex flex-col gap-0.5 mb-4">
        <h4 class="mb-0">
          <i class="bi bi-stars text-corp" aria-hidden="true"></i>
          {{ tasksMode ? $t("pages.ai_lesson.tasks_title") : $t("pages.ai_lesson.title") }}
        </h4>
        <span v-if="options" class="text-xs text-inactive">
          <template v-if="options.lesson">{{ $t("pages.ai_lesson.for_lesson") }}: <b>{{ options.lesson.lesson_name }}</b> · </template>
          {{ $t("pages.ai_lesson.course_language") }}: <b>{{ options.language.name }}</b>
        </span>
      </div>
    </template>

    <template v-slot:body_content>
      <div v-if="loadError" class="form-error" role="alert">
        <i class="pi pi-exclamation-circle mt-0.5" aria-hidden="true"></i>
        <span>{{ loadError }}</span>
      </div>

      <!-- Шаги -->
      <steps v-if="options && step <= stepItems.length" :currentStep="step" :steps="stepItems" />

      <!-- ===== 1. Бриф: тема и цель — главное, остальное свёрнуто в сводку ===== -->
      <form v-if="options && step === 1" class="flex flex-col gap-4" @submit.prevent="makePlan()">
        <!-- Задания к готовому уроку: что в нём есть — из этого ИИ и составит задания -->
        <div v-if="tasksMode && options.lesson" class="ai-lesson-source">
          <p class="mb-0 text-sm">
            <i class="pi pi-book" aria-hidden="true"></i>
            {{ $t("pages.ai_lesson.source.intro") }}
            <b>{{ $t("pages.ai_lesson.words_n", { n: options.lesson.words }) }}</b>,
            <b>{{ $t("pages.ai_lesson.phrases_n", { n: options.lesson.phrases }) }}</b>,
            <b>{{ options.lesson.has_text ? $t("pages.ai_lesson.source.with_text") : $t("pages.ai_lesson.source.no_text") }}</b>.
          </p>
          <p v-if="!options.lesson.words && !options.lesson.has_text" class="mb-0 text-xs text-danger">
            <i class="pi pi-exclamation-triangle" aria-hidden="true"></i> {{ $t("pages.ai_lesson.source.empty") }}
          </p>
          <p v-if="!options.lesson.is_draft" class="mb-0 text-xs text-warning">
            <i class="pi pi-eye" aria-hidden="true"></i> {{ $t("pages.ai_lesson.source.published") }}
          </p>
        </div>

        <div v-if="!tasksMode">
          <div class="form-group-border active">
            <i class="pi pi-lightbulb"></i>
            <input v-model="brief.topic" type="text" placeholder=" " maxlength="150" />
            <label :class="{ 'label-error': errors.topic }">
              {{ errors.topic ? errors.topic[0] : $t("pages.ai_lesson.topic") }}
            </label>
          </div>

          <!-- Подсказки тем: следующий урок раздела, которого ещё нет -->
          <div class="ai-topics">
            <span class="text-xs text-inactive">
              <i class="bi bi-stars text-corp" aria-hidden="true"></i>
              {{ $t("pages.ai_lesson.topic_suggestions") }}:
            </span>
            <span v-if="topicsLoading" class="text-xs text-inactive">{{ $t("pages.ai_lesson.topics_loading") }}</span>
            <template v-else-if="topics.length">
              <button
                v-for="item in topics"
                :key="item"
                type="button"
                class="ai-pick-chip"
                :class="{ active: brief.topic === item }"
                @click="brief.topic = item"
              >
                {{ item }}
              </button>
              <button
                type="button"
                class="btn btn-sm btn-light"
                :title="$t('pages.ai_lesson.topics_refresh')"
                :aria-label="$t('pages.ai_lesson.topics_refresh')"
                @click="loadTopics()"
              >
                <i class="pi pi-refresh" aria-hidden="true"></i>
              </button>
            </template>
            <span v-else class="text-xs text-inactive">{{ $t("pages.ai_lesson.topic_hint") }}</span>
          </div>
        </div>

        <div class="form-group-border active">
          <i class="pi pi-flag"></i>
          <textarea v-model="brief.goal" rows="2" placeholder=" " maxlength="300"></textarea>
          <label>{{ tasksMode ? $t("pages.ai_lesson.tasks_wish") : $t("pages.ai_lesson.goal") }}</label>
        </div>

        <!-- Сводка настроек: уровень, возраст, длительность… — «Изменить» раскрывает -->
        <div class="ai-brief-summary">
          <span class="text-sm font-medium">{{ briefSummary }}</span>
          <button
            type="button"
            class="btn btn-sm btn-light"
            :aria-expanded="showSettings"
            aria-controls="ai-brief-settings"
            @click="showSettings = !showSettings"
          >
            {{ showSettings ? $t("pages.ai_lesson.settings_hide") : $t("pages.ai_lesson.settings_edit") }}
            <i class="pi" :class="showSettings ? 'pi-chevron-up' : 'pi-chevron-down'" aria-hidden="true"></i>
          </button>
        </div>

        <div v-show="showSettings" id="ai-brief-settings" class="custom-grid">
          <div class="col-span-12">
            <p class="mb-2 font-medium">{{ $t("pages.ai_lesson.level") }}</p>
            <div class="ai-chips">
              <button
                v-for="item in options.cefr"
                :key="item"
                type="button"
                class="day-chip"
                :class="{ active: brief.cefr === item }"
                @click="brief.cefr = item"
              >
                {{ item }}
              </button>
            </div>
          </div>

          <div class="col-span-12 md:col-span-6">
            <p class="mb-2 font-medium">{{ $t("pages.ai_lesson.age") }}</p>
            <div class="ai-chips">
              <button
                v-for="item in options.ages"
                :key="item"
                type="button"
                class="day-chip"
                :class="{ active: brief.age === item }"
                @click="brief.age = item"
              >
                {{ ageLabel(item) }}
              </button>
            </div>
          </div>

          <div v-if="!tasksMode" class="col-span-12 md:col-span-6">
            <p class="mb-2 font-medium">{{ $t("pages.ai_lesson.minutes") }}</p>
            <div class="ai-chips">
              <button
                v-for="item in options.minutes"
                :key="item"
                type="button"
                class="day-chip"
                :class="{ active: brief.minutes === item }"
                @click="brief.minutes = item"
              >
                {{ $t("pages.ai_lesson.min", { n: item }) }}
              </button>
            </div>
          </div>

          <div v-if="!tasksMode" class="col-span-12 md:col-span-6">
            <div class="form-group-border select active label-active">
              <i class="pi pi-tag"></i>
              <select v-model="brief.lesson_type_id">
                <option v-for="item in options.lesson_types" :key="item.lesson_type_id" :value="item.lesson_type_id">
                  {{ item.lesson_type_name }}
                </option>
              </select>
              <label>{{ $t("pages.lessons.lesson_type") }}</label>
            </div>
          </div>

          <div class="col-span-12 md:col-span-6">
            <!-- Голос выбирает методист; носители языка курса — сверху -->
            <voiceSelect
              v-model="brief.voice_id"
              :lang="options.language.code"
              :invalid="!!errors.voice_id"
            />
            <p v-if="errors.voice_id" class="mb-0 mt-1 text-sm text-danger">
              {{ $t("file.audio.voice_required") }}
            </p>
          </div>

          <!-- Картинки к словам: рисует ИИ при создании урока -->
          <div v-if="!tasksMode" class="col-span-12 flex flex-col gap-1">
            <label class="custom-radio-checkbox">
              <input v-model="brief.images" type="checkbox" />
              <span>{{ $t("pages.ai_lesson.images") }}</span>
            </label>
            <p class="mb-0 text-xs text-inactive">{{ $t("pages.ai_lesson.images_hint") }}</p>
          </div>

          <div class="col-span-12">
            <p class="mb-2 font-medium" :class="{ 'text-danger': errors.task_types }">
              {{ $t("pages.ai_lesson.task_types") }}
            </p>
            <div class="grid sm:grid-cols-2 gap-2">
              <label
                v-for="type in options.task_types"
                :key="type.slug"
                class="custom-radio-checkbox"
                :class="{ 'opacity-50': !typeEnabled(type) }"
                :title="typeHint(type)"
              >
                <input v-model="brief.task_types" type="checkbox" :value="type.slug" :disabled="!typeEnabled(type)" />
                <span>
                  {{ type.name }}
                  <small v-if="inLesson(type.slug)" class="text-inactive">· {{ $t("pages.ai_lesson.source.in_lesson") }}</small>
                </span>
              </label>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="submit" class="btn btn-primary" :disabled="!canPlan">
            <i class="bi bi-stars" aria-hidden="true"></i>
            {{ tasksMode ? $t("pages.ai_lesson.make_tasks") : $t("pages.ai_lesson.make_plan") }}
          </button>
          <!-- Лимит уроков с ИИ по тарифу школы — видно до составления плана -->
          <span v-if="limitText" class="ai-limit-note" :class="{ 'is-out': limitReached }">
            <i class="pi pi-chart-bar" aria-hidden="true"></i>{{ limitText }}
          </span>
        </div>
      </form>

      <!-- ===== 2. План: вкладки по блокам, сначала читать — править по клику ===== -->
      <div v-if="plan && step === 2" class="ai-plan">
        <div class="ai-plan-tabs">
          <div class="tabs-bar" role="tablist">
            <button
              v-for="item in planTabs"
              :key="item.name"
              type="button"
              role="tab"
              class="tab-header-item"
              :class="{ active: tab === item.name }"
              :aria-selected="tab === item.name"
              @click="tab = item.name"
            >
              <span>{{ $t(`pages.ai_lesson.tabs.${item.name}`) }}</span>
              <span v-if="item.count !== undefined" class="ai-tab-count">{{ item.count }}</span>
              <span
                v-if="item.issues"
                class="ai-tab-warn"
                :title="$t('pages.ai_lesson.has_issues')"
                :aria-label="$t('pages.ai_lesson.has_issues')"
              >
                <i class="pi pi-exclamation-triangle" aria-hidden="true"></i>{{ item.issues }}
              </span>
            </button>
          </div>
        </div>

        <!-- Обзор -->
        <div v-if="tab === 'overview'" class="flex flex-col gap-4">
          <section class="summary-block">
            <div class="custom-grid">
              <div class="col-span-12 md:col-span-6">
                <div class="form-group-border active">
                  <i class="pi pi-book"></i>
                  <input v-model="plan.lesson_name" :class="{ 'is-invalid': overviewBad('lesson_name', plan.lesson_name) }" type="text" placeholder=" " maxlength="100" />
                  <label>{{ $t("pages.lessons.lesson_name") }}</label>
                </div>
              </div>
              <div class="col-span-12 md:col-span-6">
                <div class="form-group-border active">
                  <i class="pi pi-align-left"></i>
                  <input v-model="plan.lesson_description" :class="{ 'is-invalid': overviewBad('lesson_description', plan.lesson_description) }" type="text" placeholder=" " maxlength="100" />
                  <label>{{ $t("pages.lessons.lesson_description") }}</label>
                </div>
              </div>
            </div>
          </section>

          <div class="ai-overview">
            <button type="button" class="ai-ov-card" @click="tab = 'text'">
              <span class="ai-ov-head"><i class="pi pi-file" aria-hidden="true"></i>{{ plan.material.title || $t("pages.ai_lesson.material") }}</span>
              <span class="ai-ov-text">{{ plan.material.paragraphs.slice(0, 3).join(" ") || "—" }}</span>
            </button>
            <button type="button" class="ai-ov-card" @click="tab = 'words'">
              <span class="ai-ov-head"><i class="pi pi-book" aria-hidden="true"></i>{{ $t("pages.ai_lesson.words_n", { n: plan.words.length }) }}</span>
              <span class="ai-ov-text">{{ plan.words.map((w) => w.word).filter(Boolean).join(", ") || "—" }}</span>
            </button>
            <button type="button" class="ai-ov-card" @click="tab = 'phrases'">
              <span class="ai-ov-head"><i class="pi pi-comment" aria-hidden="true"></i>{{ $t("pages.ai_lesson.phrases_n", { n: plan.phrases.length }) }}</span>
              <span class="ai-ov-text">{{ plan.phrases.map((p) => p.phrase).filter(Boolean).join(" · ") || "—" }}</span>
            </button>
          </div>

          <section class="summary-block">
            <h5 class="mb-3">{{ $t("pages.ai_lesson.tasks") }} <span class="db-count">{{ plan.tasks.length }}</span></h5>
            <ol class="ai-ov-tasks">
              <li v-for="(task, ti) in plan.tasks" :key="task.id">
                <button type="button" @click="goTask(task.id)">
                  <span class="ai-task-num">{{ ti + 1 }}</span>
                  <span class="flex flex-col min-w-0 text-left">
                    <span class="truncate font-medium">{{ task.title || typeName(task.type) }}</span>
                    <span class="text-xs text-inactive truncate">{{ typeName(task.type) }} · {{ taskSize(task) }}</span>
                  </span>
                  <i v-if="taskIssue(task)" class="pi pi-exclamation-triangle ai-warn-icon" :title="$t(`pages.ai_lesson.task_issue.${taskIssue(task)}`)" aria-hidden="true"></i>
                </button>
              </li>
            </ol>
          </section>

          <p class="mb-0 flex gap-1.5 text-xs text-inactive">
            <i class="pi pi-info-circle mt-0.5 shrink-0" aria-hidden="true"></i>
            <span>{{ $t("pages.ai_lesson.plan_hint") }} {{ $t("pages.ai_lesson.autofill_hint") }}</span>
          </p>
        </div>

        <!-- Текст -->
        <section v-if="tab === 'text'" class="summary-block">
          <div class="summary-block-head">
            <h5 class="mb-0">{{ $t("pages.ai_lesson.material") }}</h5>
            <!-- Текст готового урока не меняется -->
            <div v-if="!tasksMode" class="flex items-center gap-2">
              <aiRegenButton :disabled="pending" :placeholder="$t('pages.ai_lesson.regen.material_placeholder')" @run="(w) => regenerate('material', null, w)" />
              <button type="button" class="btn btn-sm btn-light" :aria-pressed="textEditing" @click="textEditing = !textEditing">
                <i class="pi" :class="textEditing ? 'pi-check' : 'pi-pencil'" aria-hidden="true"></i>
                {{ textEditing ? $t("pages.ai_lesson.edit_done") : $t("pages.ai_lesson.edit") }}
              </button>
            </div>
          </div>
          <div v-if="textEditing" class="custom-grid">
            <div class="col-span-12">
              <div class="form-group-border active">
                <i class="pi pi-file"></i>
                <input v-model="plan.material.title" type="text" placeholder=" " maxlength="100" />
                <label>{{ $t("pages.ai_lesson.material_title") }}</label>
              </div>
            </div>
            <div class="col-span-12">
              <div class="form-group-border active">
                <i class="pi pi-align-left"></i>
                <textarea v-model="materialText" rows="10" placeholder=" "></textarea>
                <label>{{ $t("pages.ai_lesson.material_text") }}</label>
              </div>
              <p class="mt-1 mb-0 text-xs text-inactive">{{ $t("pages.ai_lesson.material_hint") }}</p>
            </div>
          </div>
          <div v-else class="ai-text" @dblclick="textEditing = !tasksMode">
            <h6 v-if="plan.material.title" class="mb-2">{{ plan.material.title }}</h6>
            <p v-for="(line, li) in plan.material.paragraphs" :key="li">
              <template v-if="speaker(line)"><b>{{ speaker(line).name }}:</b> {{ speaker(line).text }}</template>
              <template v-else>{{ line }}</template>
            </p>
            <p v-if="!plan.material.paragraphs.length" class="text-inactive">—</p>
          </div>
        </section>

        <!-- Слова: карточки, клик — правка -->
        <section v-if="tab === 'words'" class="summary-block">
          <div class="summary-block-head">
            <h5 class="mb-0">{{ $t("pages.ai_lesson.words") }} <span class="db-count">{{ plan.words.length }}</span></h5>
            <!-- Слова готового урока не меняются: правят их в словаре урока -->
            <span v-if="tasksMode" class="text-xs text-inactive">{{ $t("pages.ai_lesson.source.words_readonly") }}</span>
            <div v-else class="flex items-center gap-2">
              <aiRegenButton :disabled="pending" :placeholder="$t('pages.ai_lesson.regen.words_placeholder')" @run="(w) => regenerate('words', null, w)" />
              <button type="button" class="btn btn-sm btn-light" @click="addWord()">
                <i class="pi pi-plus" aria-hidden="true"></i><span class="max-sm:sr-only">{{ $t("add") }}</span>
              </button>
            </div>
          </div>
          <div class="ai-cards">
            <div
              v-for="w in plan.words"
              :key="w.id"
              class="ai-card"
              :class="{ editing: editing === w.id, 'is-invalid': trBad(w, 'word_translations') }"
            >
              <template v-if="editing === w.id">
                <div class="ai-card-form">
                  <label class="ai-lf">
                    <span>{{ $t("pages.dictionary.word") }}</span>
                    <input :id="`ai-edit-${w.id}`" v-model="w.word" type="text" />
                  </label>
                  <label class="ai-lf">
                    <span>{{ $t("pages.dictionary.transcription") }}</span>
                    <input v-model="w.transcription" type="text" />
                  </label>
                  <label v-for="code in trLangs" :key="code" class="ai-lf">
                    <span>{{ $t("pages.dictionary.translate.word", { lang: $t("content_lang." + code) }) }}</span>
                    <input v-model="w[code]" :class="{ 'is-invalid': bad('word_translations', w[code]) }" type="text" />
                  </label>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <label v-if="brief.images" class="custom-radio-checkbox">
                    <input v-model="w.picture" type="checkbox" />
                    <span>{{ $t("pages.ai_lesson.picture_on") }}</span>
                  </label>
                  <span v-else></span>
                  <div class="flex gap-2">
                    <button type="button" class="btn btn-sm btn-light" :title="$t('quick_add.remove')" :aria-label="$t('quick_add.remove')" @click="removeWord(w.id)">
                      <i class="pi pi-trash" aria-hidden="true"></i>
                    </button>
                    <button type="button" class="btn btn-sm btn-primary" @click="editing = null">
                      <i class="pi pi-check" aria-hidden="true"></i>{{ $t("pages.ai_lesson.edit_done") }}
                    </button>
                  </div>
                </div>
              </template>
              <template v-else>
                <div v-if="tasksMode" class="ai-card-main">
                  <span class="ai-card-title">
                    {{ w.word }}
                    <span v-if="w.transcription" class="ai-card-tr">[{{ w.transcription }}]</span>
                  </span>
                  <span v-if="trText(w)" class="ai-card-sub">{{ trText(w) }}</span>
                </div>
                <button v-else type="button" class="ai-card-main" :aria-label="$t('pages.ai_lesson.edit') + ': ' + (w.word || '')" @click="edit(w.id)">
                  <span class="ai-card-title">
                    {{ w.word || $t("pages.ai_lesson.empty_item") }}
                    <span v-if="w.transcription" class="ai-card-tr">[{{ w.transcription }}]</span>
                  </span>
                  <span v-if="trText(w)" class="ai-card-sub">{{ trText(w) }}</span>
                  <span v-else class="ai-card-sub italic">{{ $t("pages.ai_lesson.no_translation") }}</span>
                </button>
                <span v-if="tasksMode && w.picture" class="ai-card-icon active" :title="$t('pages.ai_lesson.picture_on')">
                  <i class="pi pi-image" aria-hidden="true"></i>
                </span>
                <button
                  v-if="brief.images && !tasksMode"
                  type="button"
                  class="ai-card-icon"
                  :class="{ active: w.picture }"
                  :title="w.picture ? $t('pages.ai_lesson.picture_on') : $t('pages.ai_lesson.picture_off')"
                  :aria-label="$t('pages.ai_lesson.picture_on')"
                  :aria-pressed="!!w.picture"
                  @click="w.picture = !w.picture"
                >
                  <i class="pi pi-image" aria-hidden="true"></i>
                </button>
              </template>
            </div>
          </div>
        </section>

        <!-- Фразы -->
        <section v-if="tab === 'phrases'" class="summary-block">
          <div class="summary-block-head">
            <h5 class="mb-0">{{ $t("pages.ai_lesson.phrases") }} <span class="db-count">{{ plan.phrases.length }}</span></h5>
            <div class="flex items-center gap-2">
              <aiRegenButton v-if="!tasksMode" :disabled="pending" @run="(w) => regenerate('phrases', null, w)" />
              <button type="button" class="btn btn-sm btn-light" @click="addPhrase()">
                <i class="pi pi-plus" aria-hidden="true"></i><span class="max-sm:sr-only">{{ $t("add") }}</span>
              </button>
            </div>
          </div>
          <div class="ai-cards is-wide">
            <div
              v-for="p in plan.phrases"
              :key="p.id"
              class="ai-card"
              :class="{ editing: editing === p.id, 'is-invalid': trBad(p, 'phrase_translations') }"
            >
              <template v-if="editing === p.id">
                <div class="ai-card-form is-phrase">
                  <label class="ai-lf">
                    <span>{{ $t("pages.sentences.sentence") }}</span>
                    <input :id="`ai-edit-${p.id}`" v-model="p.phrase" type="text" />
                  </label>
                  <label v-for="code in trLangs" :key="code" class="ai-lf">
                    <span>{{ $t("pages.sentences.translate.phrase", { lang: $t("content_lang." + code) }) }}</span>
                    <input v-model="p[code]" :class="{ 'is-invalid': bad('phrase_translations', p[code]) }" type="text" />
                  </label>
                </div>
                <div class="flex justify-end gap-2">
                  <button type="button" class="btn btn-sm btn-light" :title="$t('quick_add.remove')" :aria-label="$t('quick_add.remove')" @click="removePhrase(p.id)">
                    <i class="pi pi-trash" aria-hidden="true"></i>
                  </button>
                  <button type="button" class="btn btn-sm btn-primary" @click="editing = null">
                    <i class="pi pi-check" aria-hidden="true"></i>{{ $t("pages.ai_lesson.edit_done") }}
                  </button>
                </div>
              </template>
              <button v-else type="button" class="ai-card-main" :aria-label="$t('pages.ai_lesson.edit') + ': ' + (p.phrase || '')" @click="edit(p.id)">
                <span class="ai-card-title">{{ p.phrase || $t("pages.ai_lesson.empty_item") }}</span>
                <span v-if="trText(p)" class="ai-card-sub">{{ trText(p) }}</span>
                <span v-else class="ai-card-sub italic">{{ $t("pages.ai_lesson.no_translation") }}</span>
              </button>
            </div>
          </div>
        </section>

        <!-- Задания: свёрнуты, раскрывается одно -->
        <section v-if="tab === 'tasks'" class="summary-block">
          <h5 class="mb-3">{{ $t("pages.ai_lesson.tasks") }} <span class="db-count">{{ plan.tasks.length }}</span></h5>
          <div class="flex flex-col gap-2">
            <div v-for="(task, ti) in plan.tasks" :id="`ai-task-${task.id}`" :key="task.id" class="ai-task" :class="{ open: openTask === task.id, 'has-issue': taskIssue(task) }">
              <div class="ai-task-head">
                <button
                  type="button"
                  class="ai-task-toggle"
                  :aria-expanded="openTask === task.id"
                  @click="openTask = openTask === task.id ? null : task.id"
                >
                  <span class="ai-task-num">{{ ti + 1 }}</span>
                  <span class="flex flex-col min-w-0 text-left">
                    <span class="truncate font-medium">{{ task.title || typeName(task.type) }}</span>
                    <span class="text-xs text-inactive truncate">{{ typeName(task.type) }} · {{ taskSize(task) }}</span>
                    <span v-if="taskIssue(task)" class="text-xs text-danger">
                      <i class="pi pi-exclamation-triangle" aria-hidden="true"></i>
                      {{ $t(`pages.ai_lesson.task_issue.${taskIssue(task)}`) }}
                    </span>
                  </span>
                  <i class="pi ml-auto shrink-0 text-inactive" :class="openTask === task.id ? 'pi-chevron-up' : 'pi-chevron-down'" aria-hidden="true"></i>
                </button>
                <div class="ai-task-actions">
                  <button type="button" class="btn btn-sm btn-light" :disabled="ti === 0" :title="$t('pages.ai_lesson.move_up')" :aria-label="$t('pages.ai_lesson.move_up')" @click="moveTask(ti, -1)">
                    <i class="pi pi-arrow-up" aria-hidden="true"></i>
                  </button>
                  <button type="button" class="btn btn-sm btn-light" :disabled="ti === plan.tasks.length - 1" :title="$t('pages.ai_lesson.move_down')" :aria-label="$t('pages.ai_lesson.move_down')" @click="moveTask(ti, 1)">
                    <i class="pi pi-arrow-down" aria-hidden="true"></i>
                  </button>
                  <aiRegenButton :disabled="pending" @run="(w) => regenerate('task', ti, w)" />
                  <button type="button" class="btn btn-sm btn-light" :title="$t('quick_add.remove')" :aria-label="$t('quick_add.remove')" @click="removeTask(task.id)">
                    <i class="pi pi-trash" aria-hidden="true"></i>
                  </button>
                </div>
              </div>

              <div v-if="openTask === task.id" class="ai-task-body">
                <!-- Название задания: на изучаемом языке и на языках перевода курса -->
                <div class="ai-row mb-2">
                  <label class="ai-lf">
                    <span>{{ $t("pages.tasks.translate.name", { lang: options.language.name }) }}</span>
                    <input v-model="task.title" type="text" :class="{ 'is-invalid': bad('task_titles', task.title) }" />
                  </label>
                </div>
                <div class="ai-row mb-3">
                  <label v-for="code in trLangs" :key="code" class="ai-lf">
                    <span>{{ $t("pages.tasks.translate.name", { lang: $t("content_lang." + code) }) }}</span>
                    <input v-model="task['title_' + code]" :class="{ 'is-invalid': bad('task_titles', task['title_' + code]) }" type="text" />
                  </label>
                </div>

                <!-- Слова / фразы: какие входят в задание -->
                <p v-if="task.wordIds || task.phraseIds" class="ai-lf-caption">
                  {{ task.wordIds ? $t("pages.ai_lesson.labels.words_in_task") : $t("pages.ai_lesson.labels.phrases_in_task") }}
                </p>
                <div v-if="task.wordIds" class="ai-pick">
                  <button
                    v-for="w in plan.words"
                    :key="w.id"
                    type="button"
                    class="ai-pick-chip"
                    :class="{ active: task.wordIds.includes(w.id) }"
                    @click="toggle(task.wordIds, w.id)"
                  >
                    {{ w.word || "…" }}
                  </button>
                </div>
                <div v-else-if="task.phraseIds" class="ai-pick">
                  <button
                    v-for="p in plan.phrases"
                    :key="p.id"
                    type="button"
                    class="ai-pick-chip"
                    :class="{ active: task.phraseIds.includes(p.id) }"
                    @click="toggle(task.phraseIds, p.id)"
                  >
                    {{ p.phrase || "…" }}
                  </button>
                </div>

                <!-- Верно / неверно -->
                <div v-else-if="task.statements" class="flex flex-col gap-2">
                  <div v-for="(s, si) in task.statements" :key="si" class="ai-row is-statement">
                    <label class="ai-lf">
                      <span>{{ $t("pages.ai_lesson.labels.statement", { n: si + 1 }) }}</span>
                      <input v-model="s.text" type="text" />
                    </label>
                    <label v-for="code in trLangs" :key="code" class="ai-lf">
                      <span>{{ $t("pages.ai_lesson.labels.translation", { lang: $t("content_lang." + code) }) }}</span>
                      <input v-model="s[code]" type="text" />
                    </label>
                    <button type="button" class="btn btn-sm" :class="s.answer ? 'btn-outline-primary' : 'btn-light'" @click="s.answer = !s.answer">
                      {{ s.answer ? $t("pages.ai_lesson.true") : $t("pages.ai_lesson.false") }}
                    </button>
                    <button type="button" class="btn btn-sm btn-light" :aria-label="$t('quick_add.remove')" @click="task.statements.splice(si, 1)">
                      <i class="pi pi-trash" aria-hidden="true"></i>
                    </button>
                  </div>
                  <button type="button" class="btn btn-sm btn-light w-fit" @click="task.statements.push({ text: '', answer: true, ...emptyTr() })">
                    <i class="pi pi-plus" aria-hidden="true"></i>{{ $t("add") }}
                  </button>
                </div>

                <!-- Выбор ответа -->
                <div v-else-if="task.questions" class="flex flex-col gap-3">
                  <div v-for="(q, qi) in task.questions" :key="qi" class="flex flex-col gap-1.5">
                    <div class="ai-row">
                      <label class="ai-lf">
                        <span>{{ $t("pages.ai_lesson.labels.question", { n: qi + 1 }) }}</span>
                        <input v-model="q.question" type="text" />
                      </label>
                      <button type="button" class="btn btn-sm btn-light" :aria-label="$t('quick_add.remove')" @click="task.questions.splice(qi, 1)">
                        <i class="pi pi-trash" aria-hidden="true"></i>
                      </button>
                    </div>
                    <p class="ai-lf-caption pl-3">{{ $t("pages.ai_lesson.labels.answers") }}</p>
                    <div class="flex flex-wrap gap-2 pl-3">
                      <label v-for="(a, ai) in q.answers" :key="ai" class="ai-answer" :class="{ correct: a.is_correct }">
                        <input
                          type="radio"
                          :name="`q-${task.id}-${qi}`"
                          :checked="a.is_correct"
                          :aria-label="$t('pages.ai_lesson.labels.correct_answer', { n: ai + 1 })"
                          @change="setCorrect(q, ai)"
                        />
                        <input
                          v-model="a.title"
                          type="text"
                          class="ai-answer-input"
                          :aria-label="$t('pages.ai_lesson.labels.answer', { n: ai + 1 })"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <!-- Заполните пропуск: фраза, слово-пропуск (клик), неверные варианты -->
                <div v-else-if="task.items" class="flex flex-col gap-3">
                  <div v-for="(item, ii) in task.items" :key="ii" class="flex flex-col gap-1.5">
                    <div class="ai-row">
                      <label class="ai-lf">
                        <span>{{ $t("pages.ai_lesson.labels.phrase", { n: ii + 1 }) }}</span>
                        <select v-model="item.phraseId">
                          <option v-for="p in plan.phrases" :key="p.id" :value="p.id">{{ p.phrase || "…" }}</option>
                        </select>
                      </label>
                      <button type="button" class="btn btn-sm btn-light" :aria-label="$t('quick_add.remove')" @click="task.items.splice(ii, 1)">
                        <i class="pi pi-trash" aria-hidden="true"></i>
                      </button>
                    </div>
                    <p class="ai-lf-caption pl-3">{{ $t("pages.ai_lesson.blank_pick") }}</p>
                    <div class="ai-pick pl-3">
                      <button
                        v-for="(token, ki) in phraseTokens(item.phraseId)"
                        :key="ki"
                        type="button"
                        class="ai-pick-chip"
                        :class="{ active: bare(token).toLowerCase() === bare(item.answer).toLowerCase() }"
                        :title="$t('pages.ai_lesson.blank_pick')"
                        @click="item.answer = bare(token)"
                      >
                        {{ token }}
                      </button>
                    </div>
                    <div class="ai-row pl-3">
                      <label class="ai-lf">
                        <span>{{ $t("pages.ai_lesson.wrong_options") }}</span>
                        <input v-model="item.options" type="text" />
                      </label>
                    </div>
                  </div>
                  <button v-if="plan.phrases.length" type="button" class="btn btn-sm btn-light w-fit" @click="task.items.push({ phraseId: plan.phrases[0].id, answer: '', options: '' })">
                    <i class="pi pi-plus" aria-hidden="true"></i>{{ $t("add") }}
                  </button>
                </div>

                <!-- Ответьте на вопросы: открытые вопросы, ответ проверяет ИИ -->
                <div v-else-if="task.openQuestions" class="flex flex-col gap-2">
                  <div v-for="(q, qi) in task.openQuestions" :key="qi" class="ai-row">
                    <label class="ai-lf">
                      <span>{{ $t("pages.ai_lesson.labels.question", { n: qi + 1 }) }}</span>
                      <input v-model="q.question" type="text" />
                    </label>
                    <label v-for="code in trLangs" :key="code" class="ai-lf">
                      <span>{{ $t("pages.ai_lesson.labels.translation", { lang: $t("content_lang." + code) }) }}</span>
                      <input v-model="q[code]" type="text" />
                    </label>
                    <button type="button" class="btn btn-sm btn-light" :aria-label="$t('quick_add.remove')" @click="task.openQuestions.splice(qi, 1)">
                      <i class="pi pi-trash" aria-hidden="true"></i>
                    </button>
                  </div>
                  <button type="button" class="btn btn-sm btn-light w-fit" @click="task.openQuestions.push({ question: '', ...emptyTr() })">
                    <i class="pi pi-plus" aria-hidden="true"></i>{{ $t("add") }}
                  </button>
                  <p class="mb-0 text-xs text-inactive">{{ $t("pages.ai_lesson.checked_by_ai") }}</p>
                </div>

                <!-- Найдите лишнее слово: группы слов и лишнее -->
                <div v-else-if="task.sections" class="flex flex-col gap-3">
                  <div v-for="(sec, si) in task.sections" :key="si" class="ai-section">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-xs text-inactive">{{ $t("pages.ai_lesson.group", { n: si + 1 }) }}</span>
                      <button type="button" class="btn btn-sm btn-light" :aria-label="$t('quick_add.remove')" @click="task.sections.splice(si, 1)">
                        <i class="pi pi-trash" aria-hidden="true"></i>
                      </button>
                    </div>
                    <div v-for="(w, wi) in sec.words" :key="wi" class="ai-row is-word">
                      <label class="ai-lf">
                        <span>{{ $t("pages.ai_lesson.labels.group_word", { n: wi + 1 }) }}</span>
                        <input v-model="w.word" type="text" />
                      </label>
                      <label v-for="code in trLangs" :key="code" class="ai-lf">
                        <span>{{ $t("pages.dictionary.translate.word", { lang: $t("content_lang." + code) }) }}</span>
                        <input v-model="w[code]" :class="{ 'is-invalid': bad('word_translations', w[code]) }" type="text" />
                      </label>
                    </div>
                    <div class="ai-row is-word is-extra">
                      <label class="ai-lf">
                        <span>{{ $t("pages.ai_lesson.extra_word") }}</span>
                        <input v-model="sec.extra.word" type="text" />
                      </label>
                      <label v-for="code in trLangs" :key="code" class="ai-lf">
                        <span>{{ $t("pages.dictionary.translate.word", { lang: $t("content_lang." + code) }) }}</span>
                        <input v-model="sec.extra[code]" :class="{ 'is-invalid': bad('word_translations', sec.extra[code]) }" type="text" />
                      </label>
                    </div>
                  </div>
                  <p class="mb-0 text-xs text-inactive">{{ $t("pages.ai_lesson.extra_hint") }}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div v-if="regenNote" class="form-error" role="alert">
          <i class="pi pi-exclamation-circle mt-0.5" aria-hidden="true"></i>
          <span>{{ regenNote }}</span>
        </div>

        <div v-if="missing.length" class="form-error" role="alert">
          <i class="pi pi-exclamation-circle mt-0.5" aria-hidden="true"></i>
          <span>{{ missing.map((m) => $t(`pages.ai_lesson.missing.${m}`)).join(" · ") }}</span>
        </div>

        <div v-if="limitReached" class="form-error" role="alert">
          <i class="pi pi-exclamation-circle mt-0.5" aria-hidden="true"></i>
          <span>{{ $t("pages.ai_lesson.limit.reached", { date: limitResetDate }) }}</span>
        </div>

        <!-- Нижняя панель: всегда видна -->
        <div class="ai-plan-footer">
          <!-- Строка 1: информация — статистика слева, лимит справа -->
          <div class="ai-plan-footer-info">
            <div class="ai-plan-stats">
              <span><i class="pi pi-clock" aria-hidden="true"></i> ≈ {{ $t("pages.ai_lesson.min", { n: estimatedMinutes }) }}</span>
              <span><i class="pi pi-book" aria-hidden="true"></i> {{ plan.words.length }}</span>
              <span><i class="pi pi-comment" aria-hidden="true"></i> {{ plan.phrases.length }}</span>
              <span><i class="pi pi-pencil" aria-hidden="true"></i> {{ plan.tasks.length }}</span>
              <button v-if="badTasks.length" type="button" class="ai-footer-warn" @click="goTask(badTasks[0].id)">
                <i class="pi pi-exclamation-triangle" aria-hidden="true"></i>
                {{ $t("pages.ai_lesson.issues_note", { n: badTasks.length }) }}
              </button>
            </div>
            <span v-if="limitText" class="ai-limit-note" :class="{ 'is-out': limitReached }">{{ limitText }}</span>
          </div>
          <!-- Строка 2: действия — второстепенные слева, главное справа -->
          <div class="ai-plan-footer-actions">
            <div class="flex items-center gap-2">
              <button type="button" class="btn btn-light" :title="$t('back')" @click="step = 1">
                <i class="pi pi-arrow-left" aria-hidden="true"></i><span class="max-sm:sr-only">{{ $t("back") }}</span>
              </button>
              <button type="button" class="btn btn-light" :title="$t('pages.ai_lesson.replan')" @click="makePlan()">
                <i class="pi pi-refresh" aria-hidden="true"></i><span class="max-sm:sr-only">{{ $t("pages.ai_lesson.replan") }}</span>
              </button>
            </div>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="limitReached"
              :title="limitReached ? $t('pages.ai_lesson.limit.reached', { date: limitResetDate }) : undefined"
              @click="generate()"
            >
              <i class="pi pi-check" aria-hidden="true"></i>{{ tasksMode ? $t("pages.ai_lesson.add_tasks") : $t("pages.ai_lesson.create") }}
            </button>
          </div>
        </div>
      </div>

      <!-- ===== 3. Создание: этапы ===== -->
      <div v-if="step === 3" class="flex flex-col items-center gap-4 py-4 text-center">
        <template v-if="status.status !== 'failed'">
          <h5 class="mb-0">
            {{ $t(tasksMode ? "pages.ai_lesson.tasks_creating" : "pages.ai_lesson.creating_title", { name: plan?.lesson_name || "" }) }}
          </h5>
          <p v-if="status.queued" class="ai-queued mb-0">
            <i class="pi pi-clock" aria-hidden="true"></i>{{ $t("pages.ai_lesson.queued") }}
          </p>
          <ul v-if="status.stages?.length" class="ai-stages">
            <li v-for="s in status.stages" :key="s.key" :class="stageState(s)">
              <i
                class="pi"
                :class="{
                  'pi-check-circle': stageState(s) === 'done',
                  'pi-spin pi-spinner': stageState(s) === 'active',
                  'pi-circle': stageState(s) === 'wait',
                }"
                aria-hidden="true"
              ></i>
              <span>{{ $t(`pages.ai_lesson.stages.${s.key}`) }}</span>
              <span v-if="s.total > 1" class="ai-stage-count">{{ s.done }}/{{ s.total }}</span>
            </li>
          </ul>
          <i v-else class="pi pi-spin pi-spinner text-3xl text-corp" aria-hidden="true"></i>
          <div class="ai-progress" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100">
            <span :style="{ width: percent + '%' }"></span>
          </div>
          <p class="mb-0 text-xs text-inactive max-w-md">{{ $t("pages.ai_lesson.creating_hint") }}</p>
          <button type="button" class="btn btn-light" @click="close()">{{ $t("close") }}</button>
        </template>
        <template v-else>
          <i class="pi pi-times-circle text-3xl text-danger" aria-hidden="true"></i>
          <p class="mb-0">{{ status.error }}</p>
          <div class="btn-wrap justify-center">
            <nuxt-link v-if="status.lesson_id && !tasksMode" class="btn btn-light" :to="lessonLink(status.lesson_id)">
              {{ $t("pages.ai_lesson.open_draft") }}
            </nuxt-link>
            <button type="button" class="btn btn-primary" @click="step = 2">{{ $t("back") }}</button>
          </div>
        </template>
      </div>

      <!-- ===== 4. Готово ===== -->
      <div v-if="step === 4" class="flex flex-col items-center gap-3 py-6 text-center">
        <i class="pi pi-check-circle text-4xl text-success" aria-hidden="true"></i>
        <h5 class="mb-0">{{ tasksMode ? $t("pages.ai_lesson.tasks_done") : $t("pages.ai_lesson.done") }}</h5>
        <p class="mb-0 text-sm text-inactive max-w-md">{{ tasksMode ? $t("pages.ai_lesson.tasks_done_hint") : $t("pages.ai_lesson.done_hint") }}</p>
        <p v-if="status.skipped?.length" class="mb-0 text-sm text-warning">
          {{ $t("pages.ai_lesson.skipped") }}: {{ status.skipped.map(typeName).join(", ") }}
        </p>
        <div class="btn-wrap justify-center">
          <button type="button" class="btn btn-light" @click="close()">{{ $t("close") }}</button>
          <nuxt-link v-if="!tasksMode" class="btn btn-primary" :to="lessonLink(status.lesson_id)">
            <i class="pi pi-arrow-right" aria-hidden="true"></i>{{ $t("pages.ai_lesson.open_lesson") }}
          </nuxt-link>
        </div>
      </div>
    </template>
  </modal>
</template>

<script setup>
import modal from "../ui/modal.vue";
import steps from "../ui/steps.vue";
import aiRegenButton from "./aiRegenButton.vue";
import voiceSelect from "../ui/voiceSelect.vue";

const props = defineProps({
  show: { type: Boolean, default: false },
  sectionId: { type: [String, Number], required: true },
  courseSlug: { type: String, default: "" },
  levelSlug: { type: String, default: "" },
  // Задания к готовому уроку: урок, текст и слова не меняются, ИИ составляет только задания
  lessonId: { type: [String, Number], default: null },
});
const tasksMode = computed(() => !!props.lessonId);
// lesson_id в каждом запросе мастера — сервер переходит в режим «только задания»
const lessonParam = () => (props.lessonId ? { lesson_id: Number(props.lessonId) } : {});
const emit = defineEmits(["close", "created"]);

const { $axiosPlugin } = useNuxtApp();
const { t, locale } = useI18n();
const localePath = useLocalePath();

const stepItems = computed(() =>
  ["brief", "plan", "create"].map((name) => ({ title: t(`pages.ai_lesson.steps.${name}`) }))
);
const step = ref(1);
const pending = ref(false);
const pendingText = ref("");
const loadError = ref("");
const errors = ref({});
const missing = ref([]);

const options = ref(null);

// ===== Лимит уроков с ИИ в месяц (тариф школы; курсы платформы — без лимита) =====
const limit = computed(() => options.value?.limit || null);
const limitReached = computed(() => !!limit.value && !limit.value.unlimited && limit.value.left <= 0);
const limitResetDate = computed(() =>
  limit.value?.resets_at
    ? new Date(limit.value.resets_at + "T00:00:00").toLocaleDateString(intlLocale(locale.value), {
        day: "numeric",
        month: "long",
      })
    : "",
);
const limitText = computed(() => {
  if (!limit.value || limit.value.unlimited) return "";
  return limitReached.value
    ? t("pages.ai_lesson.limit.out", { total: limit.value.total })
    : t("pages.ai_lesson.limit.left", { left: limit.value.left, total: limit.value.total });
});

// Задания, которым нужны картинки к словам
const IMAGE_TASKS = ["match_words_by_pictures"];
const WORD_TASKS = ["learning_words", "form_a_word_out_of_the_letters", "insert_the_missing_letters_in_the_word", "match_words_by_pictures"];
const PHRASE_TASKS = ["form_a_sentence_out_of_the_words", "pronunciation_check"];

// ===== Бриф =====
const emptyBrief = () => ({
  topic: "",
  goal: "",
  cefr: "A2",
  age: "adult",
  minutes: 30,
  lesson_type_id: null,
  task_types: [],
  voice_id: "",
  images: true,
});
const brief = reactive(emptyBrief());
// Настройки брифа раскрыты сразу: методист видит и выбирает всё, включая голос
const showSettings = ref(true);

const canPlan = computed(() =>
  tasksMode.value
    ? brief.task_types.length > 0
    : brief.topic.trim().length >= 3 && brief.task_types.length > 0 && brief.lesson_type_id,
);

// Тип задания уже есть в готовом уроке
const inLesson = (slug) => !!options.value?.lesson?.task_types?.includes(slug);

const ageLabel = (age) => (age === "adult" ? t("pages.ai_lesson.adults") : t("pages.ai_lesson.age_years", { age }));

// «A2 · Взрослые · 30 мин · Урок · заданий: 11 · с картинками»
const briefSummary = computed(() => {
  if (!options.value) return "";
  if (tasksMode.value) {
    return [brief.cefr, ageLabel(brief.age), t("pages.ai_lesson.tasks_n", { n: brief.task_types.length })].join(" · ");
  }
  const lessonType = options.value.lesson_types.find((x) => x.lesson_type_id === brief.lesson_type_id)?.lesson_type_name;
  return [
    brief.cefr,
    ageLabel(brief.age),
    t("pages.ai_lesson.min", { n: brief.minutes }),
    lessonType,
    t("pages.ai_lesson.tasks_n", { n: brief.task_types.length }),
    brief.images ? t("pages.ai_lesson.with_images") : t("pages.ai_lesson.without_images"),
  ]
    .filter(Boolean)
    .join(" · ");
});

// Бриф по умолчанию: уровень — по курсу, остальное — как в прошлый раз у методиста
const applyDefaults = () => {
  const o = options.value;
  if (!o) return;
  const d = o.defaults || {};
  const available = o.task_types.filter((x) => x.available).map((x) => x.slug);
  Object.assign(brief, emptyBrief(), {
    cefr: o.cefr.includes(d.cefr) ? d.cefr : "A2",
    age: o.ages.includes(d.age) ? d.age : "adult",
    minutes: o.minutes.includes(Number(d.minutes)) ? Number(d.minutes) : 30,
    lesson_type_id: o.lesson_types.some((x) => x.lesson_type_id === d.lesson_type_id)
      ? d.lesson_type_id
      : o.lesson_types[0]?.lesson_type_id || null,
    images: d.images === undefined ? true : !!d.images,
  });
  const types = Array.isArray(d.task_types) ? d.task_types.filter((x) => available.includes(x)) : [];
  brief.task_types = types.length ? types : available;
  if (!brief.images) brief.task_types = brief.task_types.filter((x) => !IMAGE_TASKS.includes(x));
  // Готовый урок: по умолчанию — типы, которых в нём ещё нет (все есть — все доступные)
  if (tasksMode.value) {
    const enabled = o.task_types.filter((x) => typeEnabled(x)).map((x) => x.slug);
    const fresh = enabled.filter((x) => !inLesson(x));
    brief.task_types = fresh.length ? fresh : enabled;
  }
  // Голос не подставляется — его выбирает пользователь
};

// Подсказки тем от ИИ: следующий урок раздела
const topics = ref([]);
const topicsLoading = ref(false);
const loadTopics = async () => {
  topicsLoading.value = true;
  try {
    const { data } = await $axiosPlugin.get(`ai_lesson/topics/${props.sectionId}`, { params: { cefr: brief.cefr } });
    topics.value = data.topics || [];
  } catch {
    topics.value = [];
  } finally {
    topicsLoading.value = false;
  }
};

// ===== Загрузка вариантов брифа и голосов =====
const loadOptions = async () => {
  pending.value = true;
  pendingText.value = "";
  loadError.value = "";
  try {
    const { data } = await $axiosPlugin.get(`ai_lesson/options/${props.sectionId}`, { params: lessonParam() });
    options.value = data;
    applyDefaults();
  } catch (err) {
    loadError.value = err.response?.data?.message || t("an_error_occurred");
  } finally {
    pending.value = false;
  }
  if (!options.value || tasksMode.value) return;

  loadTopics();
};

// Тип доступен: подходит языку курса и (для заданий по картинкам) включены картинки.
// В готовом уроке картинки не рисуются — нужны хотя бы 2 слова с картинкой
const picturesReady = () => (tasksMode.value ? (options.value?.lesson?.pictures || 0) >= 2 : brief.images);
const typeEnabled = (type) => type.available && (!IMAGE_TASKS.includes(type.slug) || picturesReady());
const typeHint = (type) =>
  !type.available
    ? t("pages.ai_lesson.type_not_for_language")
    : IMAGE_TASKS.includes(type.slug) && !picturesReady()
      ? t(tasksMode.value ? "pages.ai_lesson.source.needs_pictures" : "pages.ai_lesson.type_needs_images")
      : undefined;

// Мастер в уроке: при открытии — заново (в уроке могли появиться слова и задания)
watch(
  () => props.show,
  (v) => {
    if (v && (!options.value || tasksMode.value)) loadOptions();
  },
  { immediate: true },
);

watch(
  () => brief.images,
  (on) => {
    if (!options.value || tasksMode.value) return;
    if (on) {
      for (const slug of IMAGE_TASKS) {
        const type = options.value.task_types.find((x) => x.slug === slug);
        if (type?.available && !brief.task_types.includes(slug)) brief.task_types.push(slug);
      }
    } else {
      brief.task_types = brief.task_types.filter((x) => !IMAGE_TASKS.includes(x));
    }
  },
);

const typeName = (slug) => options.value?.task_types.find((x) => x.slug === slug)?.name || slug;

// ===== План: строки от сервера ↔ id внутри формы =====
const plan = ref(null);
let seq = 0;
const tab = ref(props.lessonId ? "tasks" : "overview");
const editing = ref(null); // id слова / фразы, которое правится
const openTask = ref(null); // id раскрытого задания
const textEditing = ref(false);

// На телефоне вкладки не помещаются — выбранную прокручиваем в видимую часть
watch(tab, async () => {
  await nextTick();
  document.querySelector(".ai-plan-tabs .tab-header-item.active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
});

// «Заполните пропуск»: слова фразы (как их делит сервер — по пробелам) и слово без знаков
const bare = (token) => String(token || "").replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, "");
const phraseTokens = (id) => (plan.value?.phrases.find((p) => p.id === id)?.phrase || "").split(" ").filter(Boolean);

const fromServer = (p) => {
  const words = p.words.map((w) => ({ ...w, id: ++seq }));
  const phrases = p.phrases.map((x) => ({ ...x, id: ++seq }));
  const wordId = (text) => words.find((w) => w.word.toLowerCase() === String(text).toLowerCase())?.id;
  const phraseId = (text) => phrases.find((x) => x.phrase.toLowerCase() === String(text).toLowerCase())?.id;

  return {
    lesson_name: p.lesson_name,
    lesson_description: p.lesson_description,
    material: { title: p.material.title, paragraphs: p.material.paragraphs },
    words,
    phrases,
    tasks: p.tasks.map((task) => {
      const out = { id: ++seq, type: task.type, title: task.title || "", ...pickTitles(task) };
      if (WORD_TASKS.includes(task.type)) out.wordIds = task.words.map(wordId).filter(Boolean);
      else if (PHRASE_TASKS.includes(task.type)) out.phraseIds = task.phrases.map(phraseId).filter(Boolean);
      else if (task.type === "right_or_wrong") out.statements = task.statements.map((s) => ({ ...s }));
      else if (task.type === "choose_the_right_answer") out.questions = task.questions.map((q) => ({ ...q, answers: q.answers.map((a) => ({ ...a })) }));
      else if (task.type === "fill_in_the_blanks_in_the_sentence")
        out.items = task.items
          .map((i) => ({ phraseId: phraseId(i.phrase), answer: i.answer, options: i.options.join(", ") }))
          .filter((i) => i.phraseId);
      else if (task.type === "answer_the_questions") out.openQuestions = task.questions.map((q) => ({ ...q }));
      else if (task.type === "find_an_extra_word")
        out.sections = task.sections.map((sec) => ({ words: sec.words.map((w) => ({ ...w })), extra: { ...sec.extra } }));
      return out;
    }),
  };
};

const toServer = () => {
  const p = plan.value;
  const wordText = (id) => p.words.find((w) => w.id === id)?.word;
  const phraseText = (id) => p.phrases.find((x) => x.id === id)?.phrase;
  return {
    lesson_name: p.lesson_name,
    lesson_description: p.lesson_description,
    material: { title: p.material.title, paragraphs: p.material.paragraphs },
    words: p.words.map(({ id, ...w }) => w),
    phrases: p.phrases.map(({ id, ...x }) => x),
    tasks: p.tasks.map((task) => {
      const out = { type: task.type, title: task.title || "", ...pickTitles(task) };
      if (task.wordIds) out.words = task.wordIds.map(wordText).filter(Boolean);
      if (task.phraseIds) out.phrases = task.phraseIds.map(phraseText).filter(Boolean);
      if (task.statements) out.statements = task.statements;
      if (task.questions) out.questions = task.questions;
      if (task.items)
        out.items = task.items.map((i) => ({
          phrase: phraseText(i.phraseId),
          answer: i.answer,
          options: String(i.options || "").split(",").map((o) => o.trim()).filter(Boolean),
        }));
      if (task.openQuestions) out.questions = task.openQuestions;
      if (task.sections) out.sections = task.sections;
      return out;
    }),
  };
};

// Текст материала: абзац / реплика — строка
const materialText = computed({
  get: () => plan.value?.material.paragraphs.join("\n") || "",
  set: (v) => {
    plan.value.material.paragraphs = v.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  },
});
// Реплика диалога «Анна: Привет!» — имя жирным
const speaker = (line) => {
  const m = /^([^:]{1,30}):\s+(.+)$/.exec(line);
  return m ? { name: m[1], text: m[2] } : null;
};

const edit = async (id) => {
  editing.value = id;
  await nextTick();
  document.getElementById(`ai-edit-${id}`)?.focus();
};
const addWord = () => {
  const id = ++seq;
  plan.value.words.push({ id, word: "", transcription: "", ...emptyTr(), picture: true });
  edit(id);
};
const addPhrase = () => {
  const id = ++seq;
  plan.value.phrases.push({ id, phrase: "", ...emptyTr() });
  edit(id);
};

// Убрали слово / фразу — убираем и из заданий
const removeWord = (id) => {
  plan.value.words = plan.value.words.filter((w) => w.id !== id);
  for (const task of plan.value.tasks) if (task.wordIds) task.wordIds = task.wordIds.filter((x) => x !== id);
};
const removePhrase = (id) => {
  plan.value.phrases = plan.value.phrases.filter((x) => x.id !== id);
  for (const task of plan.value.tasks) {
    if (task.phraseIds) task.phraseIds = task.phraseIds.filter((x) => x !== id);
    if (task.items) task.items = task.items.filter((i) => i.phraseId !== id);
  }
};

const removeTask = (id) => {
  plan.value.tasks = plan.value.tasks.filter((x) => x.id !== id);
};
const moveTask = (index, dir) => {
  const list = plan.value.tasks;
  const to = index + dir;
  if (to < 0 || to >= list.length) return;
  [list[index], list[to]] = [list[to], list[index]];
};
const goTask = async (id) => {
  tab.value = "tasks";
  openTask.value = id;
  await nextTick();
  document.getElementById(`ai-task-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
};

const toggle = (list, id) => {
  const i = list.indexOf(id);
  if (i === -1) list.push(id);
  else list.splice(i, 1);
};

const setCorrect = (question, index) => {
  question.answers.forEach((a, i) => (a.is_correct = i === index));
};

// ===== Проверка плана на лету: что сервер не примет =====
const filled = (v) => !!String(v ?? "").trim();
const words = (ids) => (plan.value?.words || []).filter((w) => ids.includes(w.id) && filled(w.word));

// Задание без нужного минимума сервер не создаст — как в AiLessonService::normalize
const taskIssue = (task) => {
  if (task.wordIds) {
    let list = words(task.wordIds);
    if (task.type === "match_words_by_pictures") list = list.filter((w) => w.picture);
    else if (task.type !== "learning_words") list = list.filter((w) => w.word.trim().length >= 2);
    const min = ["learning_words", "match_words_by_pictures"].includes(task.type) ? 2 : 1;
    return list.length < min ? "not_enough_words" : null;
  }
  if (task.phraseIds) return task.phraseIds.length ? null : "not_enough_phrases";
  if (task.statements) return task.statements.filter((s) => filled(s.text)).length < 2 ? "not_enough_statements" : null;
  if (task.questions) {
    const ok = task.questions.filter((q) => {
      const answers = q.answers.filter((a) => filled(a.title));
      const correct = answers.filter((a) => a.is_correct).length;
      return filled(q.question) && answers.length >= 2 && correct >= 1 && correct < answers.length;
    });
    return ok.length ? null : "not_enough_questions";
  }
  if (task.items) return task.items.filter((i) => i.phraseId && filled(i.answer)).length < 2 ? "not_enough_phrases" : null;
  if (task.openQuestions) return task.openQuestions.some((q) => filled(q.question)) ? null : "not_enough_questions";
  if (task.sections) {
    const ok = task.sections.filter((s) => s.words.filter((w) => filled(w.word)).length >= 2 && filled(s.extra.word));
    return ok.length < 2 ? "not_enough_words" : null;
  }
  return null;
};
const badTasks = computed(() => (plan.value ? plan.value.tasks.filter((x) => taskIssue(x)) : []));

// Название и описание урока — обязательны (их ИИ не дописывает)
const overviewBad = (kind, value) => String(value ?? "").trim().length < 2;

const planTabs = computed(() => {
  const p = plan.value;
  if (!p) return [];
  const has = (kind) => (missing.value.includes(kind) ? 1 : 0);
  // Готовый урок: сначала задания; слова, фразы и текст — для справки
  if (tasksMode.value) {
    return [
      { name: "tasks", count: p.tasks.length, issues: badTasks.value.length + has("task_titles") + has("tasks") },
      { name: "words", count: p.words.length, issues: has("word_translations") },
      { name: "phrases", count: p.phrases.length, issues: has("phrase_translations") },
      ...(p.material.paragraphs.length ? [{ name: "text" }] : []),
    ];
  }
  return [
    { name: "overview", issues: ["lesson_name", "lesson_description"].filter((k) => p[k].trim().length < 2).length },
    { name: "text", issues: has("content") },
    { name: "words", count: p.words.length, issues: has("word_translations") },
    { name: "phrases", count: p.phrases.length, issues: has("phrase_translations") },
    { name: "tasks", count: p.tasks.length, issues: badTasks.value.length + has("task_titles") },
  ];
});

const taskSize = (task) => {
  if (task.wordIds) return t("pages.ai_lesson.words_n", { n: task.wordIds.length });
  if (task.phraseIds) return t("pages.ai_lesson.phrases_n", { n: task.phraseIds.length });
  if (task.statements) return t("pages.ai_lesson.statements_n", { n: task.statements.length });
  if (task.questions) return t("pages.ai_lesson.questions_n", { n: task.questions.length });
  if (task.items) return t("pages.ai_lesson.phrases_n", { n: task.items.length });
  if (task.openQuestions) return t("pages.ai_lesson.questions_n", { n: task.openQuestions.length });
  if (task.sections) return t("pages.ai_lesson.groups_n", { n: task.sections.length });
  return "";
};

// Сервер не принял план: пустые обязательные поля — красной рамкой
const bad = (kind, value) => missing.value.includes(kind) && !filled(value);

// ===== Переводы по языкам курса (options.translation_langs: kk, ru, uz…) =====
const trLangs = computed(() => (options.value?.translation_langs?.length ? options.value.translation_langs : ["kk", "ru"]));
const trMissing = (item, prefix = "") => trLangs.value.some((code) => !filled(item?.[prefix + code]));
const trBad = (item, kind) => trLangs.value.some((code) => bad(kind, item?.[code]));
const trText = (item) => trLangs.value.map((code) => item?.[code]).filter(Boolean).join(" · ");
const emptyTr = (prefix = "") => Object.fromEntries(trLangs.value.map((code) => [prefix + code, ""]));
const pickTitles = (task) => Object.fromEntries(trLangs.value.map((code) => ["title_" + code, task["title_" + code] || ""]));

// Открыть вкладку (и задание) с первым незаполненным полем
const showMissing = async () => {
  const m = missing.value;
  if (m.includes("tasks")) tab.value = "tasks";
  else if (m.includes("lesson_name") || m.includes("lesson_description") || m.includes("content")) tab.value = "overview";
  else if (m.includes("word_translations") && plan.value.words.some((w) => trMissing(w))) tab.value = "words";
  else if (m.includes("phrase_translations")) tab.value = "phrases";
  else {
    tab.value = "tasks";
    const task = plan.value.tasks.find(
      (x) =>
        (m.includes("task_titles") && (!filled(x.title) || trMissing(x, "title_"))) ||
        (m.includes("word_translations") && x.sections?.some((s) => [...s.words, s.extra].some((w) => trMissing(w)))),
    );
    if (task) openTask.value = task.id;
  }
  await nextTick();
  document.querySelector(".ai-plan .is-invalid")?.scrollIntoView({ behavior: "smooth", block: "center" });
};

// Примерное время урока: чтение материала + задания
const estimatedMinutes = computed(() => {
  const p = plan.value;
  if (!p) return 0;
  let seconds = Math.min(5, Math.ceil(p.material.paragraphs.length / 2)) * 60;
  for (const task of p.tasks) {
    if (task.wordIds) seconds += task.wordIds.length * 25;
    if (task.phraseIds) seconds += task.phraseIds.length * 45;
    if (task.statements) seconds += task.statements.length * 30;
    if (task.questions) seconds += task.questions.length * 40;
    if (task.items) seconds += task.items.length * 40;
    if (task.openQuestions) seconds += task.openQuestions.length * 90;
    if (task.sections) seconds += task.sections.length * 20;
  }
  return Math.max(5, Math.round(seconds / 60));
});

const payloadBrief = () => ({
  topic: brief.topic,
  goal: brief.goal || null,
  cefr: brief.cefr,
  age: brief.age,
  minutes: brief.minutes,
  lesson_type_id: brief.lesson_type_id,
  task_types: brief.task_types,
  voice_id: brief.voice_id,
  images: brief.images,
});

// Ошибка брифа (422): поля из свёрнутой части — раскрываем её
const showBriefErrors = (data) => {
  errors.value = data;
  step.value = 1;
  if (Object.keys(data).some((k) => k !== "topic")) showSettings.value = true;
};

const makePlan = async () => {
  if (!canPlan.value || pending.value) return;
  // Голос нужен при создании урока — просим выбрать его сразу, в брифе
  if (!brief.voice_id) {
    showBriefErrors({ voice_id: [t("file.audio.voice_required")] });
    return;
  }
  pending.value = true;
  pendingText.value = t("pages.ai_lesson.planning");
  errors.value = {};
  missing.value = [];
  regenNote.value = "";
  try {
    const { data } = await $axiosPlugin.post(`ai_lesson/plan/${props.sectionId}`, { brief: payloadBrief(), ...lessonParam() });
    plan.value = fromServer(data.plan);
    tab.value = tasksMode.value ? "tasks" : "overview";
    editing.value = null;
    openTask.value = null;
    textEditing.value = false;
    step.value = 2;
  } catch (err) {
    if (err.response?.status === 422) showBriefErrors(err.response.data);
    else loadError.value = err.response?.data?.message || t("an_error_occurred");
  } finally {
    pending.value = false;
    pendingText.value = "";
  }
};

// ===== «Другой вариант» одного блока: остальной план (с правками) не меняется =====
const regenNote = ref("");
const regenerate = async (block, taskIndex, wish) => {
  if (pending.value) return;
  pending.value = true;
  pendingText.value = t("pages.ai_lesson.regen.pending");
  regenNote.value = "";
  missing.value = [];
  // После ответа id в плане новые — раскрытое задание запоминаем по номеру
  const openIndex = plan.value.tasks.findIndex((x) => x.id === openTask.value);
  try {
    const { data } = await $axiosPlugin.post(`ai_lesson/regenerate/${props.sectionId}`, {
      brief: payloadBrief(),
      plan: toServer(),
      block,
      task_index: taskIndex,
      wish: wish || null,
      ...lessonParam(),
    });
    plan.value = fromServer(data.plan);
    editing.value = null;
    openTask.value = openIndex >= 0 ? plan.value.tasks[openIndex]?.id ?? null : null;
    // Задание, в котором после правки не хватило данных, сервер убирает — говорим об этом
    if (data.task_errors?.length) {
      regenNote.value = t("pages.ai_lesson.regen.dropped", {
        tasks: data.task_errors.map((e) => typeName(e.type)).join(", "),
      });
    }
  } catch (err) {
    regenNote.value = err.response?.data?.message || t("an_error_occurred");
  } finally {
    pending.value = false;
    pendingText.value = "";
  }
};

// ===== Создание и опрос хода =====
const status = ref({});
let pollTimer = null;
const percent = computed(() =>
  status.value.total ? Math.round((status.value.progress / status.value.total) * 100) : 0,
);
// Этап: идёт сейчас (отмечает сервер) / готов / ждёт
const stageState = (s) => (s.active ? "active" : s.done >= s.total ? "done" : "wait");

const poll = (uuid, delay = 2000) => {
  clearTimeout(pollTimer);
  pollTimer = setTimeout(async () => {
    try {
      const { data } = await $axiosPlugin.get(`ai_lesson/status/${uuid}`);
      status.value = data;
      if (data.status === "done") {
        step.value = 4;
        emit("created", data.lesson_id);
        return;
      }
      if (data.status === "failed") {
        emit("created", data.lesson_id);
        return;
      }
    } catch {
      // Сеть моргнула — пробуем дальше
    }
    poll(uuid);
  }, delay);
};

const generate = async () => {
  if (pending.value) return;
  pending.value = true;
  pendingText.value = "";
  missing.value = [];
  loadError.value = "";
  try {
    const { data } = await $axiosPlugin.post(`ai_lesson/generate/${props.sectionId}`, {
      brief: payloadBrief(),
      plan: toServer(),
      ...lessonParam(),
    });
    status.value = { status: "pending", progress: 0, total: data.total };
    step.value = 3;
    poll(data.uuid, 600);
    // Урок засчитан в лимит месяца
    if (limit.value && !limit.value.unlimited) {
      limit.value.used++;
      limit.value.left = Math.max(0, limit.value.left - 1);
    }
  } catch (err) {
    if (err.response?.status === 429 && err.response.data?.limit) {
      options.value.limit = err.response.data.limit;
    }
    if (err.response?.status === 422) {
      missing.value = err.response.data.missing || [];
      if (missing.value.length) showMissing();
      else showBriefErrors(err.response.data);
    } else {
      loadError.value = err.response?.data?.message || t("an_error_occurred");
    }
  } finally {
    pending.value = false;
  }
};

const lessonLink = (lessonId) =>
  localePath(`/dashboard/courses/${props.courseSlug}/${props.levelSlug}/${props.sectionId}/${lessonId}`);

const close = () => {
  // Урок создаётся — опрос останавливаем, создание продолжится на сервере
  // и пришлёт уведомление в колокольчик
  clearTimeout(pollTimer);
  step.value = 1;
  plan.value = null;
  status.value = {};
  errors.value = {};
  missing.value = [];
  regenNote.value = "";
  loadError.value = "";
  showSettings.value = true;
  tab.value = tasksMode.value ? "tasks" : "overview";
  editing.value = null;
  openTask.value = null;
  applyDefaults();
  emit("close");
};

onBeforeUnmount(() => clearTimeout(pollTimer));
</script>
