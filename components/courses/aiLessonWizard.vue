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
          {{ $t("pages.ai_lesson.title") }}
        </h4>
        <span v-if="options" class="text-xs text-inactive">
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

      <!-- ===== 1. Бриф ===== -->
      <form v-if="options && step === 1" class="custom-grid" @submit.prevent="makePlan()">
        <div class="col-span-12">
          <div class="form-group-border active">
            <i class="pi pi-lightbulb"></i>
            <input v-model="brief.topic" type="text" placeholder=" " maxlength="150" />
            <label :class="{ 'label-error': errors.topic }">
              {{ errors.topic ? errors.topic[0] : $t("pages.ai_lesson.topic") }}
            </label>
          </div>
          <p class="mt-1 mb-0 text-xs text-inactive">{{ $t("pages.ai_lesson.topic_hint") }}</p>
        </div>

        <div class="col-span-12">
          <div class="form-group-border active">
            <i class="pi pi-flag"></i>
            <textarea v-model="brief.goal" rows="2" placeholder=" " maxlength="300"></textarea>
            <label>{{ $t("pages.ai_lesson.goal") }}</label>
          </div>
        </div>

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
              {{ item === "adult" ? $t("pages.ai_lesson.adults") : item }}
            </button>
          </div>
        </div>

        <div class="col-span-12 md:col-span-6">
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

        <div class="col-span-12 md:col-span-6">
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
          <div class="form-group-border select active label-active">
            <i class="pi pi-microphone"></i>
            <select v-model="brief.voice_id" :disabled="!voices.length">
              <option disabled value="">{{ voicesLoading ? $t("loading") : $t("file.audio.choose_a_voice") }}</option>
              <option v-for="voice in voices" :key="voice.voice_id" :value="voice.voice_id">{{ voice.name }}</option>
            </select>
            <label :class="{ 'label-error': errors.voice_id }">{{ $t("file.audio.voice") }}</label>
          </div>
        </div>

        <!-- Картинки к словам: рисует ИИ при создании урока -->
        <div class="col-span-12 flex flex-col gap-1">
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
              <span>{{ type.name }}</span>
            </label>
          </div>
        </div>

        <div class="col-span-12">
          <button type="submit" class="btn btn-primary" :disabled="!canPlan">
            <i class="bi bi-stars" aria-hidden="true"></i>
            {{ $t("pages.ai_lesson.make_plan") }}
          </button>
        </div>
      </form>

      <!-- ===== 2. План ===== -->
      <div v-if="plan && step === 2" class="ai-plan flex flex-col gap-4">
        <div class="ai-summary">
          <span><i class="pi pi-clock" aria-hidden="true"></i> ≈ {{ $t("pages.ai_lesson.min", { n: estimatedMinutes }) }}</span>
          <span><i class="pi pi-book" aria-hidden="true"></i> {{ $t("pages.ai_lesson.words_n", { n: plan.words.length }) }}</span>
          <span><i class="pi pi-comment" aria-hidden="true"></i> {{ $t("pages.ai_lesson.phrases_n", { n: plan.phrases.length }) }}</span>
          <span><i class="pi pi-pencil" aria-hidden="true"></i> {{ $t("pages.ai_lesson.tasks_n", { n: plan.tasks.length }) }}</span>
        </div>
        <p class="mb-0 flex gap-1.5 text-xs text-inactive">
          <i class="pi pi-info-circle mt-0.5 shrink-0" aria-hidden="true"></i>
          <span>{{ $t("pages.ai_lesson.plan_hint") }}</span>
        </p>

        <!-- Урок -->
        <section class="summary-block">
          <h5 class="mb-3">{{ $t("pages.ai_lesson.lesson") }}</h5>
          <div class="custom-grid">
            <div class="col-span-12 md:col-span-6">
              <div class="form-group-border active">
                <i class="pi pi-book"></i>
                <input v-model="plan.lesson_name" :class="{ 'is-invalid': bad('lesson_name', plan.lesson_name) }" type="text" placeholder=" " maxlength="100" />
                <label :class="{ 'label-error': missing.includes('lesson_name') }">{{ $t("pages.lessons.lesson_name") }}</label>
              </div>
            </div>
            <div class="col-span-12 md:col-span-6">
              <div class="form-group-border active">
                <i class="pi pi-align-left"></i>
                <input v-model="plan.lesson_description" type="text" placeholder=" " maxlength="100" />
                <label :class="{ 'label-error': missing.includes('lesson_description') }">{{ $t("pages.lessons.lesson_description") }}</label>
              </div>
            </div>
          </div>
        </section>

        <!-- Материал -->
        <section class="summary-block">
          <div class="summary-block-head">
            <h5 class="mb-0">{{ $t("pages.ai_lesson.material") }}</h5>
            <aiRegenButton :disabled="pending" :placeholder="$t('pages.ai_lesson.regen.material_placeholder')" @run="(w) => regenerate('material', null, w)" />
          </div>
          <div class="custom-grid">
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
                <textarea v-model="materialText" rows="6" placeholder=" "></textarea>
                <label>{{ $t("pages.ai_lesson.material_text") }}</label>
              </div>
              <p class="mt-1 mb-0 text-xs text-inactive">{{ $t("pages.ai_lesson.material_hint") }}</p>
            </div>
          </div>
        </section>

        <!-- Слова -->
        <section class="summary-block">
          <div class="summary-block-head">
            <h5 class="mb-0">{{ $t("pages.ai_lesson.words") }} <span class="db-count">{{ plan.words.length }}</span></h5>
            <div class="flex items-center gap-2">
              <aiRegenButton :disabled="pending" :placeholder="$t('pages.ai_lesson.regen.words_placeholder')" @run="(w) => regenerate('words', null, w)" />
              <button type="button" class="btn btn-sm btn-light" @click="addWord()">
                <i class="pi pi-plus" aria-hidden="true"></i>{{ $t("add") }}
              </button>
            </div>
          </div>
          <div class="flex flex-col gap-2">
            <div v-for="w in plan.words" :key="w.id" class="ai-row is-word">
              <input v-model="w.word" type="text" :placeholder="$t('pages.dictionary.word')" :aria-label="$t('pages.dictionary.word')" />
              <input v-model="w.transcription" type="text" :placeholder="$t('pages.dictionary.transcription')" :aria-label="$t('pages.dictionary.transcription')" />
              <input v-model="w.ru" :class="{ 'is-invalid': bad('word_translations', w.ru) }" type="text" placeholder="ru" :aria-label="$t('pages.dictionary.translate.ru')" />
              <input v-model="w.kk" :class="{ 'is-invalid': bad('word_translations', w.kk) }" type="text" placeholder="kk" :aria-label="$t('pages.dictionary.translate.kk')" />
              <button
                v-if="brief.images"
                type="button"
                class="btn btn-sm"
                :class="w.picture ? 'btn-outline-primary' : 'btn-light opacity-60'"
                :title="w.picture ? $t('pages.ai_lesson.picture_on') : $t('pages.ai_lesson.picture_off')"
                :aria-label="$t('pages.ai_lesson.picture_on')"
                :aria-pressed="!!w.picture"
                @click="w.picture = !w.picture"
              >
                <i class="pi pi-image" aria-hidden="true"></i>
              </button>
              <button type="button" class="btn btn-sm btn-light" :title="$t('quick_add.remove')" :aria-label="$t('quick_add.remove')" @click="removeWord(w.id)">
                <i class="pi pi-trash" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        </section>

        <!-- Фразы -->
        <section class="summary-block">
          <div class="summary-block-head">
            <h5 class="mb-0">{{ $t("pages.ai_lesson.phrases") }} <span class="db-count">{{ plan.phrases.length }}</span></h5>
            <div class="flex items-center gap-2">
              <aiRegenButton :disabled="pending" @run="(w) => regenerate('phrases', null, w)" />
              <button type="button" class="btn btn-sm btn-light" @click="addPhrase()">
                <i class="pi pi-plus" aria-hidden="true"></i>{{ $t("add") }}
              </button>
            </div>
          </div>
          <div class="flex flex-col gap-2">
            <div v-for="p in plan.phrases" :key="p.id" class="ai-row">
              <input v-model="p.phrase" type="text" :placeholder="$t('pages.sentences.sentence')" :aria-label="$t('pages.sentences.sentence')" />
              <input v-model="p.ru" :class="{ 'is-invalid': bad('phrase_translations', p.ru) }" type="text" placeholder="ru" :aria-label="$t('pages.sentences.translate.ru')" />
              <input v-model="p.kk" :class="{ 'is-invalid': bad('phrase_translations', p.kk) }" type="text" placeholder="kk" :aria-label="$t('pages.sentences.translate.kk')" />
              <button type="button" class="btn btn-sm btn-light" :title="$t('quick_add.remove')" :aria-label="$t('quick_add.remove')" @click="removePhrase(p.id)">
                <i class="pi pi-trash" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        </section>

        <!-- Задания -->
        <section class="summary-block">
          <h5 class="mb-3">{{ $t("pages.ai_lesson.tasks") }} <span class="db-count">{{ plan.tasks.length }}</span></h5>
          <div class="flex flex-col gap-3">
            <div v-for="(task, ti) in plan.tasks" :key="task.id" class="ai-task">
              <div class="flex items-center justify-between gap-2 mb-2">
                <b>{{ ti + 1 }}. {{ typeName(task.type) }}</b>
                <div class="flex items-center gap-2">
                  <aiRegenButton :disabled="pending" @run="(w) => regenerate('task', ti, w)" />
                  <button type="button" class="btn btn-sm btn-light" :title="$t('quick_add.remove')" :aria-label="$t('quick_add.remove')" @click="removeTask(task.id)">
                    <i class="pi pi-trash" aria-hidden="true"></i>
                  </button>
                </div>
              </div>

              <input v-model="task.title" type="text" class="mb-2" :class="{ 'is-invalid': bad('task_titles', task.title) }" :placeholder="$t('pages.ai_lesson.task_title') + ' (' + options.language.name + ')'" />
              <div class="ai-row mb-2">
                <input v-model="task.title_ru" :class="{ 'is-invalid': bad('task_titles', task.title_ru) }" type="text" :placeholder="$t('pages.ai_lesson.task_title') + ' (ru)'" />
                <input v-model="task.title_kk" :class="{ 'is-invalid': bad('task_titles', task.title_kk) }" type="text" :placeholder="$t('pages.ai_lesson.task_title') + ' (kk)'" />
              </div>

              <!-- Слова / фразы: какие входят в задание -->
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
                  <input v-model="s.text" type="text" :placeholder="$t('pages.sentences.sentence')" />
                  <input v-model="s.ru" type="text" placeholder="ru" />
                  <input v-model="s.kk" type="text" placeholder="kk" />
                  <button type="button" class="btn btn-sm" :class="s.answer ? 'btn-outline-primary' : 'btn-light'" @click="s.answer = !s.answer">
                    {{ s.answer ? $t("pages.ai_lesson.true") : $t("pages.ai_lesson.false") }}
                  </button>
                  <button type="button" class="btn btn-sm btn-light" :aria-label="$t('quick_add.remove')" @click="task.statements.splice(si, 1)">
                    <i class="pi pi-trash" aria-hidden="true"></i>
                  </button>
                </div>
              </div>

              <!-- Выбор ответа -->
              <div v-else-if="task.questions" class="flex flex-col gap-3">
                <div v-for="(q, qi) in task.questions" :key="qi" class="flex flex-col gap-1.5">
                  <div class="ai-row">
                    <input v-model="q.question" type="text" :placeholder="$t('pages.ai_lesson.question')" />
                    <button type="button" class="btn btn-sm btn-light" :aria-label="$t('quick_add.remove')" @click="task.questions.splice(qi, 1)">
                      <i class="pi pi-trash" aria-hidden="true"></i>
                    </button>
                  </div>
                  <div class="flex flex-wrap gap-2 pl-3">
                    <label v-for="(a, ai) in q.answers" :key="ai" class="ai-answer" :class="{ correct: a.is_correct }">
                      <input type="radio" :name="`q-${task.id}-${qi}`" :checked="a.is_correct" @change="setCorrect(q, ai)" />
                      <input v-model="a.title" type="text" class="ai-answer-input" />
                    </label>
                  </div>
                </div>
              </div>

              <!-- Заполните пропуск: фраза, слово-пропуск (клик), неверные варианты -->
              <div v-else-if="task.items" class="flex flex-col gap-3">
                <div v-for="(item, ii) in task.items" :key="ii" class="flex flex-col gap-1.5">
                  <div class="ai-row">
                    <select v-model="item.phraseId" class="ai-select" :aria-label="$t('pages.sentences.sentence')">
                      <option v-for="p in plan.phrases" :key="p.id" :value="p.id">{{ p.phrase || "…" }}</option>
                    </select>
                    <button type="button" class="btn btn-sm btn-light" :aria-label="$t('quick_add.remove')" @click="task.items.splice(ii, 1)">
                      <i class="pi pi-trash" aria-hidden="true"></i>
                    </button>
                  </div>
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
                    <input v-model="item.options" type="text" :placeholder="$t('pages.ai_lesson.wrong_options')" :aria-label="$t('pages.ai_lesson.wrong_options')" />
                  </div>
                </div>
                <button v-if="plan.phrases.length" type="button" class="btn btn-sm btn-light w-fit" @click="task.items.push({ phraseId: plan.phrases[0].id, answer: '', options: '' })">
                  <i class="pi pi-plus" aria-hidden="true"></i>{{ $t("add") }}
                </button>
              </div>

              <!-- Ответьте на вопросы: открытые вопросы, ответ проверяет ИИ -->
              <div v-else-if="task.openQuestions" class="flex flex-col gap-2">
                <div v-for="(q, qi) in task.openQuestions" :key="qi" class="ai-row">
                  <input v-model="q.question" type="text" :placeholder="$t('pages.ai_lesson.question')" />
                  <input v-model="q.ru" type="text" placeholder="ru" />
                  <input v-model="q.kk" type="text" placeholder="kk" />
                  <button type="button" class="btn btn-sm btn-light" :aria-label="$t('quick_add.remove')" @click="task.openQuestions.splice(qi, 1)">
                    <i class="pi pi-trash" aria-hidden="true"></i>
                  </button>
                </div>
                <button type="button" class="btn btn-sm btn-light w-fit" @click="task.openQuestions.push({ question: '', ru: '', kk: '' })">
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
                    <input v-model="w.word" type="text" :placeholder="$t('pages.dictionary.word')" />
                    <input v-model="w.ru" :class="{ 'is-invalid': bad('word_translations', w.ru) }" type="text" placeholder="ru" />
                    <input v-model="w.kk" :class="{ 'is-invalid': bad('word_translations', w.kk) }" type="text" placeholder="kk" />
                  </div>
                  <div class="ai-row is-word is-extra">
                    <input v-model="sec.extra.word" type="text" :placeholder="$t('pages.ai_lesson.extra_word')" :aria-label="$t('pages.ai_lesson.extra_word')" />
                    <input v-model="sec.extra.ru" :class="{ 'is-invalid': bad('word_translations', sec.extra.ru) }" type="text" placeholder="ru" />
                    <input v-model="sec.extra.kk" :class="{ 'is-invalid': bad('word_translations', sec.extra.kk) }" type="text" placeholder="kk" />
                  </div>
                </div>
                <p class="mb-0 text-xs text-inactive">{{ $t("pages.ai_lesson.extra_hint") }}</p>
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

        <div class="btn-wrap">
          <button type="button" class="btn btn-light" @click="step = 1">
            <i class="pi pi-arrow-left" aria-hidden="true"></i>{{ $t("back") }}
          </button>
          <button type="button" class="btn btn-light" @click="makePlan()">
            <i class="pi pi-refresh" aria-hidden="true"></i>{{ $t("pages.ai_lesson.replan") }}
          </button>
          <button type="button" class="btn btn-primary" @click="generate()">
            <i class="pi pi-check" aria-hidden="true"></i>{{ $t("pages.ai_lesson.create") }}
          </button>
        </div>
      </div>

      <!-- ===== 3. Создание ===== -->
      <div v-if="step === 3" class="flex flex-col items-center gap-4 py-6 text-center">
        <template v-if="status.status !== 'failed'">
          <i class="pi pi-spin pi-spinner text-3xl text-corp" aria-hidden="true"></i>
          <p class="mb-0 font-medium">{{ $t(`pages.ai_lesson.creating.${status.step || "start"}`) }}</p>
          <div class="ai-progress" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100">
            <span :style="{ width: percent + '%' }"></span>
          </div>
          <p class="mb-0 text-xs text-inactive">{{ $t("pages.ai_lesson.creating_hint") }}</p>
        </template>
        <template v-else>
          <i class="pi pi-times-circle text-3xl text-danger" aria-hidden="true"></i>
          <p class="mb-0">{{ status.error }}</p>
          <div class="btn-wrap justify-center">
            <nuxt-link v-if="status.lesson_id" class="btn btn-light" :to="lessonLink(status.lesson_id)">
              {{ $t("pages.ai_lesson.open_draft") }}
            </nuxt-link>
            <button type="button" class="btn btn-primary" @click="step = 2">{{ $t("back") }}</button>
          </div>
        </template>
      </div>

      <!-- ===== 4. Готово ===== -->
      <div v-if="step === 4" class="flex flex-col items-center gap-3 py-6 text-center">
        <i class="pi pi-check-circle text-4xl text-success" aria-hidden="true"></i>
        <h5 class="mb-0">{{ $t("pages.ai_lesson.done") }}</h5>
        <p class="mb-0 text-sm text-inactive max-w-md">{{ $t("pages.ai_lesson.done_hint") }}</p>
        <p v-if="status.skipped?.length" class="mb-0 text-sm text-warning">
          {{ $t("pages.ai_lesson.skipped") }}: {{ status.skipped.map(typeName).join(", ") }}
        </p>
        <div class="btn-wrap justify-center">
          <button type="button" class="btn btn-light" @click="close()">{{ $t("close") }}</button>
          <nuxt-link class="btn btn-primary" :to="lessonLink(status.lesson_id)">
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

const props = defineProps({
  show: { type: Boolean, default: false },
  sectionId: { type: [String, Number], required: true },
  courseSlug: { type: String, required: true },
  levelSlug: { type: String, required: true },
});
const emit = defineEmits(["close", "created"]);

const { $axiosPlugin } = useNuxtApp();
const { t } = useI18n();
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
const voices = ref([]);
const voicesLoading = ref(false);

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

const canPlan = computed(
  () => brief.topic.trim().length >= 3 && brief.task_types.length > 0 && brief.lesson_type_id,
);

// ===== Загрузка вариантов брифа и голосов =====
const loadOptions = async () => {
  pending.value = true;
  pendingText.value = "";
  loadError.value = "";
  try {
    const { data } = await $axiosPlugin.get(`ai_lesson/options/${props.sectionId}`);
    options.value = data;
    if (!brief.lesson_type_id) brief.lesson_type_id = data.lesson_types[0]?.lesson_type_id || null;
    if (!brief.task_types.length) {
      brief.task_types = data.task_types.filter((x) => x.available).map((x) => x.slug);
    }
  } catch (err) {
    loadError.value = err.response?.data?.message || t("an_error_occurred");
  } finally {
    pending.value = false;
  }

  voicesLoading.value = true;
  try {
    const { data } = await $axiosPlugin.get("elevenlabs/list_voices");
    voices.value = data?.voices || [];
    if (!brief.voice_id && voices.value.length) brief.voice_id = voices.value[0].voice_id;
  } catch {
    voices.value = [];
  } finally {
    voicesLoading.value = false;
  }
};

watch(
  () => props.show,
  (v) => {
    if (v && !options.value) loadOptions();
  },
  { immediate: true },
);

// Тип доступен: подходит языку курса и (для заданий по картинкам) включены картинки
const typeEnabled = (type) => type.available && (!IMAGE_TASKS.includes(type.slug) || brief.images);
const typeHint = (type) =>
  !type.available
    ? t("pages.ai_lesson.type_not_for_language")
    : IMAGE_TASKS.includes(type.slug) && !brief.images
      ? t("pages.ai_lesson.type_needs_images")
      : undefined;
watch(
  () => brief.images,
  (on) => {
    if (!options.value) return;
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
const WORD_TASKS = ["learning_words", "form_a_word_out_of_the_letters", "insert_the_missing_letters_in_the_word", "match_words_by_pictures"];
// Задания, которым нужны картинки к словам
const IMAGE_TASKS = ["match_words_by_pictures"];
const PHRASE_TASKS = ["form_a_sentence_out_of_the_words", "pronunciation_check"];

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
      const out = { id: ++seq, type: task.type, title: task.title || "", title_ru: task.title_ru, title_kk: task.title_kk };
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
      const out = { type: task.type, title: task.title || "", title_ru: task.title_ru, title_kk: task.title_kk };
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

const addWord = () => plan.value.words.push({ id: ++seq, word: "", transcription: "", ru: "", kk: "", picture: true });
const addPhrase = () => plan.value.phrases.push({ id: ++seq, phrase: "", ru: "", kk: "" });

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
// Сервер не принял план: пустые обязательные поля — красной рамкой
const bad = (kind, value) => missing.value.includes(kind) && !String(value ?? "").trim();
const scrollToInvalid = async () => {
  await nextTick();
  document.querySelector(".ai-plan .is-invalid")?.scrollIntoView({ behavior: "smooth", block: "center" });
};

const removeTask = (id) => {
  plan.value.tasks = plan.value.tasks.filter((x) => x.id !== id);
};

const toggle = (list, id) => {
  const i = list.indexOf(id);
  if (i === -1) list.push(id);
  else list.splice(i, 1);
};

const setCorrect = (question, index) => {
  question.answers.forEach((a, i) => (a.is_correct = i === index));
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

const makePlan = async () => {
  if (!canPlan.value || pending.value) return;
  pending.value = true;
  pendingText.value = t("pages.ai_lesson.planning");
  errors.value = {};
  missing.value = [];
  try {
    const { data } = await $axiosPlugin.post(`ai_lesson/plan/${props.sectionId}`, { brief: payloadBrief() });
    plan.value = fromServer(data.plan);
    step.value = 2;
  } catch (err) {
    if (err.response?.status === 422) {
      errors.value = err.response.data;
      step.value = 1;
    } else {
      loadError.value = err.response?.data?.message || t("an_error_occurred");
    }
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
  try {
    const { data } = await $axiosPlugin.post(`ai_lesson/regenerate/${props.sectionId}`, {
      brief: payloadBrief(),
      plan: toServer(),
      block,
      task_index: taskIndex,
      wish: wish || null,
    });
    plan.value = fromServer(data.plan);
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

const poll = (uuid) => {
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
  }, 2000);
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
    });
    status.value = { status: "pending", progress: 0, total: data.total };
    step.value = 3;
    poll(data.uuid);
  } catch (err) {
    if (err.response?.status === 422) {
      missing.value = err.response.data.missing || [];
      if (missing.value.length) scrollToInvalid();
      if (!missing.value.length) {
        errors.value = err.response.data;
        step.value = 1;
      }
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
  clearTimeout(pollTimer);
  // Урок создаётся — не сбрасываем, создание продолжится на сервере
  step.value = 1;
  plan.value = null;
  status.value = {};
  errors.value = {};
  missing.value = [];
  regenNote.value = "";
  loadError.value = "";
  Object.assign(brief, { ...emptyBrief(), lesson_type_id: options.value?.lesson_types[0]?.lesson_type_id || null,
    task_types: options.value ? options.value.task_types.filter((x) => x.available).map((x) => x.slug) : [],
    voice_id: voices.value[0]?.voice_id || "" });
  emit("close");
};

onBeforeUnmount(() => clearTimeout(pollTimer));
</script>
