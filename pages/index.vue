<template>
  <div class="landing">
    <!-- Hero -->
    <section class="hero px-4 lg:px-12">
      <div class="hero-bg" aria-hidden="true">
        <span class="blob blob-1"></span>
        <span class="blob blob-2"></span>
        <span class="hero-grid"></span>
      </div>

      <div class="container-x hero-inner">
        <div class="hero-text">
          <span class="eyebrow">
            <i class="pi pi-sparkles"></i>
            {{ $t("pages.home.hero.badge") }}
          </span>
          <h1 class="hero-title">
            {{ $t("pages.home.hero.title_1") }}
            <span class="accent">{{ $t("pages.home.hero.title_2") }}</span>
          </h1>
          <p class="hero-lead">{{ $t("pages.home.hero.description") }}</p>

          <a href="#ai-lessons" class="ai-new-link">
            <span class="ai-new-badge">{{ $t("pages.home.hero.ai_new_badge") }}</span>
            {{ $t("pages.home.hero.ai_new") }}
            <i class="pi pi-arrow-right" aria-hidden="true"></i>
          </a>

          <div class="btn-wrap">
            <a :href="registerUrl" class="btn btn-lg btn-primary !px-7">
              <i class="pi pi-building"></i>
              {{ $t("pages.home.hero.create_school") }}
            </a>
            <button
              type="button"
              class="btn btn-lg btn-light !px-7"
              @click="openDemo"
            >
              <i class="pi pi-desktop"></i>
              {{ $t("pages.home.demo.request_button") }}
            </button>
          </div>

          <div class="learn-self">
            <span class="text-inactive">{{ $t("pages.home.hero.learn_title") }}</span>
            <a :href="aiUrl" class="learn-link">
              <i class="pi pi-sparkles"></i>{{ $t("pages.home.hero.learn_ai") }}
            </a>
            <a :href="liveUrl" class="learn-link">
              <i class="pi pi-video"></i>{{ $t("pages.home.hero.learn_live") }}
            </a>
          </div>
        </div>

        <!-- Макет кабинета: урок, задание, посещаемость -->
        <div class="hero-visual" aria-hidden="true">
          <div class="mock-window">
            <div class="mock-bar">
              <span></span><span></span><span></span>
              <b class="mock-bar-title">{{ $t("pages.home.hero.mock.lesson") }}</b>
              <em class="mock-live"><i></i>{{ $t("pages.home.hero.mock.live") }}</em>
            </div>
            <div class="mock-stage">
              <div class="mock-tile mock-tile-main has-photo">
                <img
                  class="mock-photo"
                  src="/images/conference/people/mentor.webp"
                  alt=""
                  width="900"
                  height="675"
                  fetchpriority="high"
                />
                <span class="mock-name">
                  <i class="pi pi-microphone"></i>{{ $t("pages.home.hero.mock.teacher") }}
                </span>
              </div>
              <div class="mock-side">
                <div
                  v-for="pupil in mockPupils"
                  :key="pupil.name"
                  class="mock-tile"
                  :class="{ 'has-photo': pupil.photo }"
                  :style="pupil.photo ? null : bg(pupil.bg)"
                >
                  <img
                    v-if="pupil.photo"
                    class="mock-photo"
                    :src="`/images/conference/people/${pupil.photo}.webp`"
                    alt=""
                    width="480"
                    height="360"
                  />
                  <span v-else class="mock-avatar" :style="{ '--av': pupil.color }">
                    {{ pupil.name.charAt(0) }}
                  </span>
                  <span class="mock-name">
                    <i class="pi" :class="pupil.muted ? 'pi-volume-off' : 'pi-microphone'"></i>{{ pupil.name }}
                  </span>
                </div>
              </div>
            </div>
            <div class="mock-tools">
              <i class="pi pi-microphone"></i>
              <i class="pi pi-video"></i>
              <i class="pi pi-desktop"></i>
              <i class="pi pi-pen-to-square"></i>
              <i class="pi pi-comments"></i>
              <i class="pi pi-sign-out mock-leave"></i>
            </div>
          </div>

          <div class="float-card float-task">
            <div class="float-icon bg-success"><i class="pi pi-check"></i></div>
            <div>
              <small class="text-inactive">{{ $t("pages.home.hero.mock.task_done") }}</small>
              <b>{{ $t("pages.home.hero.mock.task_name") }}</b>
            </div>
            <span class="float-score">92%</span>
          </div>

          <div class="float-card float-attendance">
            <small class="text-inactive">{{ $t("pages.home.hero.mock.attendance") }}</small>
            <div class="flex items-end gap-x-3">
              <b class="text-3xl leading-none">87%</b>
              <div class="mini-bars">
                <i style="height: 55%"></i>
                <i style="height: 70%"></i>
                <i style="height: 62%"></i>
                <i style="height: 85%"></i>
                <i style="height: 92%"></i>
              </div>
            </div>
          </div>

          <div class="float-card float-next">
            <div class="float-icon bg-corp"><i class="pi pi-calendar"></i></div>
            <div>
              <small class="text-inactive">{{ $t("pages.home.hero.mock.next") }}</small>
              <b>{{ $t("pages.home.hero.mock.next_time") }}</b>
              <small class="block text-inactive">{{ $t("pages.home.hero.mock.group") }}</small>
            </div>
          </div>
        </div>
      </div>

      <!-- Цифры -->
      <div class="container-x stats" v-reveal>
        <div v-for="stat in stats" :key="stat" class="stat">
          <b>{{ $t(`pages.home.stats.${stat}.value`) }}</b>
          <span>{{ $t(`pages.home.stats.${stat}.label`) }}</span>
        </div>
      </div>
    </section>

    <!-- Кому подойдёт -->
    <section class="section px-4 lg:px-12">
      <div class="container-x">
        <div class="section-head" v-reveal>
          <span class="kicker">{{ $t("pages.home.audience.kicker") }}</span>
          <h2>{{ $t("pages.home.audience.title") }}</h2>
          <p>{{ $t("pages.home.audience.description") }}</p>
        </div>

        <div class="audience">
          <div
            v-for="(item, index) in audience"
            :key="item.key"
            class="card card-xl audience-card"
            :class="{ 'audience-card-main': index === 0 }"
            v-reveal
            :style="{ transitionDelay: index * 80 + 'ms' }"
          >
            <div class="audience-icon"><i :class="item.icon"></i></div>
            <h3>{{ $t(`pages.home.audience.${item.key}.title`) }}</h3>
            <p class="text-inactive">{{ $t(`pages.home.audience.${item.key}.text`) }}</p>
            <ul class="check-list">
              <li v-for="n in 4" :key="n">
                <i class="pi pi-check"></i>
                {{ $t(`pages.home.audience.${item.key}.items.${n}`) }}
              </li>
            </ul>
            <div class="btn-wrap mt-auto pt-4">
              <a
                v-for="link in item.links"
                :key="link.label"
                :href="link.href"
                class="btn"
                :class="link.primary ? 'btn-primary' : 'btn-light'"
              >
                {{ $t(link.label) }}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Возможности кабинета -->
    <section id="features" class="section section-tint px-4 lg:px-12">
      <div class="container-x">
        <div class="section-head" v-reveal>
          <span class="kicker">{{ $t("pages.home.features.kicker") }}</span>
          <h2>{{ $t("pages.home.features.title") }}</h2>
          <p>{{ $t("pages.home.features.description") }}</p>
        </div>

        <div class="features">
          <div
            v-for="(feature, index) in features"
            :key="feature.key"
            class="feature"
            v-reveal
            :style="{ transitionDelay: (index % 3) * 80 + 'ms' }"
          >
            <div class="feature-icon" :style="{ '--fc': feature.color }"><i :class="feature.icon"></i></div>
            <h4>{{ $t(`pages.home.features.${feature.key}.title`) }}</h4>
            <p>{{ $t(`pages.home.features.${feature.key}.text`) }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Уроки с ИИ: генерация урока в разделе своего курса -->
    <section id="ai-lessons" class="section section-ai px-4 lg:px-12">
      <div class="container-x split">
        <div class="split-text" v-reveal>
          <span class="kicker"><i class="pi pi-sparkles" aria-hidden="true"></i> {{ $t("pages.home.ai_lessons.kicker") }}</span>
          <h2>{{ $t("pages.home.ai_lessons.title") }}</h2>
          <p class="text-inactive text-lg">{{ $t("pages.home.ai_lessons.description") }}</p>
          <ul class="check-list">
            <li v-for="n in 4" :key="n">
              <i class="pi pi-check"></i>{{ $t(`pages.home.ai_lessons.items.${n}`) }}
            </li>
          </ul>
        </div>

        <!-- Макет мастера: тема → план со словами и заданиями → черновик -->
        <div class="ai-mock card card-xl" v-reveal aria-hidden="true">
          <div class="ai-mock-head">
            <b><i class="pi pi-sparkles"></i> {{ $t("pages.home.ai_lessons.mock.title") }}</b>
            <span class="ai-mock-pill">{{ $t("pages.home.ai_lessons.mock.course") }}</span>
          </div>

          <div class="ai-mock-topic">
            <small>{{ $t("pages.home.ai_lessons.mock.topic") }}</small>
            <span class="ai-mock-typed">{{ $t("pages.home.ai_lessons.mock.topic_value") }}</span>
          </div>
          <div class="ai-mock-hints">
            <small><i class="pi pi-sparkles"></i> {{ $t("pages.home.ai_lessons.mock.hints") }}:</small>
            <span>{{ $t("pages.home.ai_lessons.mock.hint_1") }}</span>
            <span>{{ $t("pages.home.ai_lessons.mock.hint_2") }}</span>
          </div>

          <div class="ai-mock-tabs">
            <span>{{ $t("pages.home.ai_lessons.mock.tab_text") }}</span>
            <span class="active">{{ $t("pages.home.ai_lessons.mock.tab_words") }} <em>8</em></span>
            <span>{{ $t("pages.home.ai_lessons.mock.tab_tasks") }} <em>9</em></span>
          </div>

          <div class="ai-mock-words">
            <div v-for="(w, i) in mockWords" :key="w.word" class="ai-mock-word" :style="{ animationDelay: 0.6 + i * 0.25 + 's' }">
              <span class="ai-mock-pic">{{ w.pic }}</span>
              <span class="flex flex-col min-w-0">
                <b>{{ w.word }}</b>
                <small>{{ $t(`pages.home.ai_lessons.mock.${w.key}`) }}</small>
              </span>
            </div>
          </div>

          <div class="ai-mock-tasks">
            <div v-for="(task, i) in mockTasks" :key="task.title" class="ai-mock-task" :style="{ animationDelay: 1.4 + i * 0.25 + 's' }">
              <span class="ai-mock-num">{{ i + 1 }}</span>
              <span class="flex flex-col min-w-0">
                <b>{{ task.title }}</b>
                <small>{{ $t(`pages.home.tasks.list.${task.type}`) }}</small>
              </span>
            </div>
          </div>

          <div class="ai-mock-foot">
            <small><i class="pi pi-eye-slash"></i> {{ $t("pages.home.ai_lessons.mock.draft") }}</small>
            <span class="ai-mock-btn"><i class="pi pi-check"></i> {{ $t("pages.home.ai_lessons.mock.create") }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Задания -->
    <section id="tasks" class="section px-4 lg:px-12">
      <div class="container-x split">
        <div class="split-text" v-reveal>
          <span class="kicker">{{ $t("pages.home.tasks.kicker") }}</span>
          <h2>{{ $t("pages.home.tasks.title") }}</h2>
          <p class="text-inactive text-lg">{{ $t("pages.home.tasks.description") }}</p>
          <ul class="check-list">
            <li v-for="n in 3" :key="n">
              <i class="pi pi-check"></i>{{ $t(`pages.home.tasks.items.${n}`) }}
            </li>
          </ul>
        </div>
        <div class="task-cloud" v-reveal>
          <span
            v-for="(task, index) in taskTypes"
            :key="task.key"
            class="task-chip"
            :style="{ animationDelay: index * 0.35 + 's' }"
          >
            <i :class="task.icon"></i>
            {{ $t(`pages.home.tasks.list.${task.key}`) }}
          </span>
        </div>
      </div>
    </section>

    <!-- Онлайн-урок -->
    <section id="lesson" class="section section-tint px-4 lg:px-12">
      <div class="container-x split split-reverse">
        <div class="split-text" v-reveal>
          <span class="kicker">{{ $t("pages.home.lesson.kicker") }}</span>
          <h2>{{ $t("pages.home.lesson.title") }}</h2>
          <p class="text-inactive text-lg">{{ $t("pages.home.lesson.description") }}</p>
          <div class="lesson-points">
            <div v-for="point in lessonPoints" :key="point.key" class="lesson-point">
              <i :class="point.icon"></i>
              <span>{{ $t(`pages.home.lesson.points.${point.key}`) }}</span>
            </div>
          </div>
        </div>

        <div class="board-mock card card-xl" v-reveal aria-hidden="true">
          <div class="board-head">
            <b>{{ $t("pages.home.lesson.mock.board") }}</b>
            <div class="board-avatars">
              <span :style="bg('city')"></span>
              <span :style="bg('palms')"></span>
              <span :style="bg('flat')"></span>
              <em>+5</em>
            </div>
          </div>
          <div class="board-body">
            <div class="board-sentence">
              <span class="word">I</span>
              <span class="word">have</span>
              <span class="word word-gap">______</span>
              <span class="word">London</span>
              <span class="word">twice</span>
            </div>
            <div class="board-options">
              <span class="opt">went</span>
              <span class="opt opt-right">been to</span>
              <span class="opt">go</span>
            </div>
            <svg class="board-scribble" viewBox="0 0 220 60" fill="none">
              <path
                d="M6 40 C 40 8, 70 8, 92 34 S 150 58, 214 14"
                stroke="currentColor"
                stroke-width="4"
                stroke-linecap="round"
              />
            </svg>
          </div>
          <div class="board-chat">
            <div class="bubble">{{ $t("pages.home.lesson.mock.msg_1") }}</div>
            <div class="bubble bubble-me">{{ $t("pages.home.lesson.mock.msg_2") }}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Успеваемость -->
    <section class="section px-4 lg:px-12">
      <div class="container-x split">
        <div class="split-text" v-reveal>
          <span class="kicker">{{ $t("pages.home.progress.kicker") }}</span>
          <h2>{{ $t("pages.home.progress.title") }}</h2>
          <p class="text-inactive text-lg">{{ $t("pages.home.progress.description") }}</p>
          <ul class="check-list">
            <li v-for="n in 4" :key="n">
              <i class="pi pi-check"></i>{{ $t(`pages.home.progress.items.${n}`) }}
            </li>
          </ul>
        </div>

        <div class="card card-xl table-mock" v-reveal aria-hidden="true">
          <div class="table-mock-head">
            <b>{{ $t("pages.home.progress.mock.title") }}</b>
            <span class="xl-badge"><i class="pi pi-file-excel"></i> Excel</span>
          </div>
          <div class="table-mock-row table-mock-th">
            <span>{{ $t("pages.home.progress.mock.learner") }}</span>
            <span>{{ $t("pages.home.progress.mock.attendance") }}</span>
            <span>{{ $t("pages.home.progress.mock.result") }}</span>
            <span>{{ $t("pages.home.progress.mock.program") }}</span>
          </div>
          <div v-for="row in progressRows" :key="row.name" class="table-mock-row">
            <span class="font-medium">{{ row.name }}</span>
            <span><em class="chip" :class="level(row.att, 80, 60)">{{ row.att }}%</em></span>
            <span><em class="chip" :class="level(row.res, 70, 50)">{{ row.res }}%</em></span>
            <span class="prog"><i :style="{ width: row.prog + '%' }"></i></span>
          </div>
        </div>
      </div>
    </section>

    <!-- Как начать -->
    <section class="section section-tint px-4 lg:px-12">
      <div class="container-x">
        <div class="section-head" v-reveal>
          <span class="kicker">{{ $t("pages.home.steps.kicker") }}</span>
          <h2>{{ $t("pages.home.steps.title") }}</h2>
        </div>
        <div class="steps-row">
          <div
            v-for="n in 3"
            :key="n"
            class="step-card"
            v-reveal
            :style="{ transitionDelay: (n - 1) * 100 + 'ms' }"
          >
            <span class="step-num">{{ n }}</span>
            <h4>{{ $t(`pages.home.steps.${n}.title`) }}</h4>
            <p class="text-inactive mb-0">{{ $t(`pages.home.steps.${n}.text`) }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Видео -->
    <section class="section px-4 lg:px-12">
      <div class="container-x">
        <div class="section-head" v-reveal>
          <span class="kicker">{{ $t("pages.home.video.kicker") }}</span>
          <h2>{{ $t("pages.home.video.title") }}</h2>
        </div>
        <!-- Плеер (hls.js, plyr, постер ~1,5 МБ) — только когда до видео
             недалеко долистали; до этого — плашка того же размера -->
        <div ref="videoFrame" class="video-frame" v-reveal>
          <videoPlayer
            v-if="showVideo"
            :src="config.public.apiBase + '/media/get/QSY7hqAANPiNyKfbvYsdrXCXJpgK70jKi128EJTt.m3u8'"
            :preview="false"
            :poster="config.public.apiBase + '/media/get/suUf67reTVXNDXXjmX26bqPpLrcc6Vwv7Kw0RXtf.jpg'"
          />
          <div v-else class="video-placeholder"></div>
        </div>
      </div>
    </section>

    <!-- Вопросы -->
    <section id="faq" class="section section-tint px-4 lg:px-12">
      <div class="container-x faq-wrap">
        <div class="section-head" v-reveal>
          <span class="kicker">{{ $t("pages.home.faq.kicker") }}</span>
          <h2>{{ $t("pages.home.faq.title") }}</h2>
        </div>
        <div class="faq" v-reveal>
          <details v-for="n in 5" :key="n" class="faq-item" :open="n === 1">
            <summary>
              {{ $t(`pages.home.faq.${n}.q`) }}
              <i class="pi pi-plus"></i>
            </summary>
            <p>{{ $t(`pages.home.faq.${n}.a`) }}</p>
          </details>
        </div>
      </div>
    </section>

    <!-- Заявка -->
    <section id="demo" class="px-4 lg:px-12 py-16 lg:py-24">
      <div class="container-x cta" v-reveal>
        <div class="cta-glow" aria-hidden="true"></div>
        <h2>{{ $t("pages.home.cta.title") }}</h2>
        <p>{{ $t("pages.home.cta.description") }}</p>
        <div class="btn-wrap justify-center">
          <button type="button" class="btn btn-lg btn-light !px-8" @click="openDemo">
            <i class="pi pi-desktop"></i>
            {{ $t("pages.home.demo.request_button") }}
          </button>
          <a :href="registerUrl" class="btn btn-lg cta-outline !px-8">
            <i class="pi pi-building"></i>
            {{ $t("pages.home.hero.create_school") }}
          </a>
        </div>
      </div>
    </section>

    <client-only>
      <modal
        :show="demoModalIsVisible"
        :onClose="() => (demoModalIsVisible = false)"
        :className="'modal-lg'"
        :showLoader="pendingSend"
        :closeOnClickSelf="false"
      >
        <template v-slot:header_content>
          <h4>{{ $t("pages.home.demo_modal.title") }}</h4>
        </template>
        <template v-slot:body_content>
          <p class="mb-0" v-if="requestIsSended === true">
            {{ $t("pages.home.demo_modal.sended") }}
          </p>
          <template v-else>
            <p>
              {{ $t("pages.home.demo_modal.description") }}
            </p>
            <form @submit.prevent="sendRequestToDemo" ref="formRef">
              <div class="form-group-border active mb-5 mt-4">
                <i class="pi pi-user"></i>
                <input
                  autoComplete="new-user-name"
                  name="name"
                  type="text"
                  placeholder=" "
                />
                <label :class="{ 'label-error': errors.name }">
                  {{ errors.name ? errors.name[0] : $t("form.first_name") }}
                </label>
              </div>

              <div class="form-group-border active mb-5">
                <i class="pi pi-mobile"></i>
                <input
                  autoComplete="phone"
                  name="phone"
                  v-mask="'+7 (###) ###-####'"
                  placeholder=" "
                />
                <label :class="{ 'label-error': errors.phone }">
                  {{ errors.phone ? errors.phone[0] : $t("form.phone") }}
                </label>
              </div>

              <label class="custom-radio-checkbox">
                <input type="checkbox" v-model="accept" />
                <span
                  ><p>
                    {{ $t("pages.home.demo_modal.consent.text") }}
                    <nuxt-link :to="publicPath('/privacy-policy')" target="_blank">{{
                      $t("pages.home.demo_modal.consent.link")
                    }}</nuxt-link
                    >{{ $t("pages.home.demo_modal.consent.text_2") }}
                  </p></span
                >
              </label>

              <button
                type="submit"
                class="btn btn-primary"
                :class="!accept ? 'disabled' : ''"
              >
                <i class="pi pi-arrow-right"></i>
                {{ $t("continue") }}
              </button>
            </form>
          </template>
        </template>
      </modal>
    </client-only>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, defineAsyncComponent } from "vue";
import modal from "../components/ui/modal.vue";
const videoPlayer = defineAsyncComponent(() => import("../components/ui/videoPlayer.vue"));

const { t, localeProperties } = useI18n();
const { $axiosPlugin, $contacts } = useNuxtApp();
const config = useRuntimeConfig();
const publicPath = usePublicPath();

const demoModalIsVisible = ref(false);
const pendingSend = ref(false);
const requestIsSended = ref(false);
const accept = ref(false);
const errors = ref([]);
const formRef = ref(null);

// Регистрация школы — на основном домене, учёба — в школах AI и EasySpeak
const registerUrl = "https://easyspeak.kz/auth/register";
const aiUrl = "https://ai.easyspeak.kz/auth/login";
const liveUrl = "https://easyspeak.kz/auth/login";

const siteUrl = useRequestURL().origin;
usePageSeo({
  title: () => $contacts.name + " — " + t("pages.home.header-title"),
  description: () => t("pages.home.description"),
  // schema.org: организация и сайт — для карточки в поиске
  jsonLd: () => ({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: $contacts.name,
        url: siteUrl,
        logo: siteUrl + "/icon-512.png",
        email: $contacts.email,
        telephone: $contacts.phone,
      },
      {
        "@type": "WebSite",
        name: $contacts.site_name,
        url: siteUrl,
        inLanguage: localeProperties.value.code,
      },
    ],
  }),
});

// Мелкие плашки макета — уменьшенные копии фонов (public/images/conference/thumbs, 400px WebP)
const bg = (name) => ({ backgroundImage: `url(/images/conference/thumbs/${name}.webp)` });

// Участники в макете урока: с фото — камера включена, без — аватар на фоне
const mockPupils = [
  { name: "Айгерім", photo: "girl" },
  { name: "Даниял", photo: "boy", muted: true },
  { name: "Мария", bg: "sakura", color: "139 92 246" },
];

const stats = ["languages", "tasks", "lesson", "roles"];

const audience = [
  {
    key: "school",
    icon: "pi pi-building",
    links: [{ label: "pages.home.hero.create_school", href: registerUrl, primary: true }],
  },
  {
    key: "tutor",
    icon: "pi pi-user",
    links: [{ label: "pages.home.audience.tutor.button", href: registerUrl, primary: true }],
  },
  {
    key: "learner",
    icon: "pi pi-graduation-cap",
    links: [
      { label: "pages.home.hero.learn_ai", href: aiUrl, primary: true },
      { label: "pages.home.hero.learn_live", href: liveUrl },
    ],
  },
];

const features = [
  { key: "courses", icon: "pi pi-book", color: "59 130 246" },
  { key: "tasks", icon: "pi pi-th-large", color: "139 92 246" },
  { key: "conference", icon: "pi pi-video", color: "236 72 153" },
  { key: "schedule", icon: "pi pi-calendar-clock", color: "249 115 22" },
  { key: "checking", icon: "pi pi-list-check", color: "20 184 166" },
  { key: "progress", icon: "pi pi-chart-bar", color: "34 197 94" },
  { key: "payments", icon: "pi pi-wallet", color: "234 179 8" },
  { key: "branding", icon: "pi pi-palette", color: "244 63 94" },
  { key: "team", icon: "pi pi-users", color: "14 165 233" },
];

// Макет «Урок с ИИ»: слова урока (на изучаемом языке) и задания плана
const mockWords = [
  { word: "coffee", key: "w_1", pic: "☕" },
  { word: "cake", key: "w_2", pic: "🍰" },
  { word: "the bill", key: "w_3", pic: "🧾" },
  { word: "waiter", key: "w_4", pic: "🤵" },
];
const mockTasks = [
  { title: "Meet the new words!", type: "learning_words" },
  { title: "What's on the menu?", type: "match_words_by_pictures" },
  { title: "Can I ___ a coffee?", type: "fill_in_the_blanks_in_the_sentence" },
];

const taskTypes = [
  { key: "learning_words", icon: "pi pi-bookmark" },
  { key: "match_words_by_pictures", icon: "pi pi-image" },
  { key: "pronunciation_check", icon: "pi pi-microphone" },
  { key: "form_a_sentence_out_of_the_words", icon: "pi pi-align-left" },
  { key: "fill_in_the_blanks_in_the_sentence", icon: "pi pi-pencil" },
  { key: "choose_the_right_answer", icon: "pi pi-check-circle" },
  { key: "right_or_wrong", icon: "pi pi-sort-alt" },
  { key: "find_an_extra_word", icon: "pi pi-filter" },
  { key: "form_a_word_out_of_the_letters", icon: "pi pi-sort-alpha-down" },
  { key: "insert_the_missing_letters_in_the_word", icon: "pi pi-ellipsis-h" },
  { key: "match_same_words", icon: "pi pi-link" },
  { key: "find_the_stressed_syllable", icon: "pi pi-volume-up" },
  { key: "answer_the_questions", icon: "pi pi-question-circle" },
  { key: "match_sentences_with_materials", icon: "pi pi-headphones" },
];

const lessonPoints = [
  { key: "video", icon: "pi pi-video" },
  { key: "board", icon: "pi pi-pen-to-square" },
  { key: "materials", icon: "pi pi-folder-open" },
  { key: "tasks", icon: "pi pi-list-check" },
  { key: "chat", icon: "pi pi-comments" },
  { key: "attendance", icon: "pi pi-check-square" },
];

const progressRows = [
  { name: "Айгерім С.", att: 100, res: 94, prog: 82 },
  { name: "Даниял К.", att: 88, res: 76, prog: 64 },
  { name: "Мария П.", att: 71, res: 63, prog: 48 },
  { name: "Тимур Н.", att: 45, res: 41, prog: 23 },
];

const level = (value, good, warn) =>
  value >= good ? "chip-good" : value >= warn ? "chip-warn" : "chip-bad";

const openDemo = () => {
  demoModalIsVisible.value = true;
};

const sendRequestToDemo = async () => {
  pendingSend.value = true;
  const formData = new FormData(formRef.value);
  formData.append("lang", localeProperties.value.code);
  await $axiosPlugin
    .post("/demo/request", formData)
    .then(() => {
      requestIsSended.value = true;
      errors.value = [];
    })
    .catch((err) => {
      errors.value = err.response.data;
    })
    .finally(() => {
      pendingSend.value = false;
    });
};

// Плавное появление блоков при прокрутке. До монтирования всё видно —
// страница остаётся читаемой и без скриптов
let observer = null;
const vReveal = {
  mounted(el) {
    if (typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (!observer) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              const target = entry.target;
              target.classList.add("is-visible");
              observer.unobserve(target);
              // Анимация прошла — возвращаем блоку его собственные переходы (наведение)
              setTimeout(() => {
                target.classList.remove("reveal", "is-visible");
                target.style.transitionDelay = "";
              }, 1500);
            }
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
      );
    }
    el.classList.add("reveal");
    observer.observe(el);
  },
  unmounted(el) {
    observer?.unobserve(el);
  },
};

// Видео — по приближению к блоку (за ~600px до него)
const videoFrame = ref(null);
const showVideo = ref(false);
let videoObserver = null;
onMounted(() => {
  if (!("IntersectionObserver" in window) || !videoFrame.value) {
    showVideo.value = true;
    return;
  }
  videoObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        showVideo.value = true;
        videoObserver?.disconnect();
        videoObserver = null;
      }
    },
    { rootMargin: "600px 0px" },
  );
  videoObserver.observe(videoFrame.value);
});
onBeforeUnmount(() => videoObserver?.disconnect());

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});
</script>

<style scoped>
.landing {
  overflow-x: clip;
}

.container-x {
  max-width: 1200px;
  margin: 0 auto;
}

/* ---------- Hero ---------- */
.hero {
  position: relative;
  padding-top: 4.5rem;
  padding-bottom: 3.5rem;
  isolation: isolate;
}

.hero-bg {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
}

.blob {
  position: absolute;
  border-radius: 9999px;
  filter: blur(80px);
  opacity: 0.35;
}

.blob-1 {
  width: 520px;
  height: 520px;
  background: rgb(var(--corp));
  top: -180px;
  right: -120px;
  animation: drift 18s ease-in-out infinite alternate;
}

.blob-2 {
  width: 420px;
  height: 420px;
  background: #22c55e;
  bottom: -160px;
  left: -140px;
  opacity: 0.18;
  animation: drift 22s ease-in-out infinite alternate-reverse;
}

.hero-grid {
  position: absolute;
  inset: 0;
  background-image: linear-gradient(rgb(148 163 184 / 0.12) 1px, transparent 1px),
    linear-gradient(90deg, rgb(148 163 184 / 0.12) 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: radial-gradient(ellipse at 50% 30%, black 20%, transparent 70%);
}

@keyframes drift {
  to {
    transform: translate(-60px, 50px) scale(1.08);
  }
}

.hero-inner {
  display: grid;
  gap: 3rem;
  align-items: center;
}

@media (min-width: 1024px) {
  .hero-inner {
    grid-template-columns: 1.05fr 1fr;
    gap: 4rem;
  }
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.9rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 500;
  color: rgb(var(--corp));
  background: rgb(var(--corp) / 0.1);
  border: 1px solid rgb(var(--corp) / 0.2);
  margin-bottom: 1.25rem;
}

.hero-title {
  font-size: clamp(2.3rem, 5vw, 3.8rem);
  line-height: 1.05;
  margin-bottom: 1.25rem;
}

.accent {
  display: block;
  background: linear-gradient(90deg, rgb(var(--corp)), #8b5cf6 60%, #22c55e);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.hero-lead {
  font-size: 1.15rem;
  line-height: 1.65;
  max-width: 36rem;
  margin-bottom: 2rem;
  @apply text-slate-600 dark:text-slate-300;
}

.learn-self {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  margin-top: 1.75rem;
  font-size: 0.95rem;
}

.learn-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-weight: 500;
}

/* Макет окна урока */
.hero-visual {
  position: relative;
  padding: 1.5rem 0.5rem 3rem;
}

/* Светлое в светлой теме, тёмное — в тёмной */
.mock-window {
  border-radius: 1.25rem;
  overflow: hidden;
  @apply bg-white dark:bg-slate-900;
  box-shadow: 0 40px 80px -30px rgb(15 23 42 / 0.35), 0 0 0 1px rgb(148 163 184 / 0.3);
  transform: perspective(1400px) rotateY(-6deg) rotateX(3deg);
  transition: transform 0.6s ease;
}

.hero-visual:hover .mock-window {
  transform: perspective(1400px) rotateY(0) rotateX(0);
}

.mock-bar {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.7rem 1rem;
  @apply bg-slate-50 text-slate-700 border-b border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-transparent;
}

.mock-bar > span {
  width: 10px;
  height: 10px;
  border-radius: 9999px;
  @apply bg-slate-300 dark:bg-slate-600;
}

.mock-bar-title {
  margin-left: 0.6rem;
  font-size: 0.8rem;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mock-live {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-style: normal;
  font-size: 0.72rem;
  @apply text-red-500 dark:text-red-300;
  white-space: nowrap;
}

.mock-live i {
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  background: #ef4444;
  animation: blink 1.4s infinite;
}

@keyframes blink {
  50% {
    opacity: 0.3;
  }
}

.mock-stage {
  display: grid;
  grid-template-columns: 2.2fr 1fr;
  gap: 0.5rem;
  padding: 0.5rem;
}

.mock-side {
  display: grid;
  gap: 0.5rem;
}

.mock-tile {
  position: relative;
  border-radius: 0.75rem;
  background-size: cover;
  background-position: center;
  min-height: 70px;
}

.mock-tile {
  display: grid;
  place-items: center;
  overflow: hidden;
}

/* Затемнение фона, чтобы аватар читался */
.mock-tile::before {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgb(15 23 42 / 0.25), rgb(15 23 42 / 0.55));
}

.mock-tile-main {
  min-height: 230px;
}

/* Плитка с камерой: фото на всю плитку, затемнение только снизу под подписью */
.mock-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 30%;
}

.mock-tile.has-photo::before {
  z-index: 1;
  background: linear-gradient(180deg, transparent 55%, rgb(15 23 42 / 0.55));
}

/* Маленькие плитки: аватар сверху, чтобы не наезжал на подпись */
.mock-side .mock-tile {
  align-items: start;
  padding-top: 0.45rem;
  min-height: 88px;
}

.mock-side .mock-avatar {
  width: 32px;
  height: 32px;
  font-size: 0.85rem;
  box-shadow: 0 0 0 2px rgb(255 255 255 / 0.85), 0 8px 16px -8px rgb(0 0 0 / 0.5);
}

.mock-tile-main::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 2;
  border-radius: inherit;
  box-shadow: inset 0 0 0 2px #22c55e;
}

.mock-avatar {
  position: relative;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 9999px;
  font-weight: 600;
  font-size: 1rem;
  color: #fff;
  background: linear-gradient(135deg, rgb(var(--av)), rgb(var(--av) / 0.7));
  box-shadow: 0 0 0 3px rgb(255 255 255 / 0.85), 0 10px 20px -8px rgb(0 0 0 / 0.5);
}

.mock-avatar-lg {
  width: 84px;
  height: 84px;
  font-size: 2rem;
  box-shadow: 0 0 0 4px rgb(255 255 255 / 0.9), 0 16px 30px -10px rgb(0 0 0 / 0.55);
}

/* Говорящий: расходящиеся кольца */
.mock-avatar.is-speaking::before,
.mock-avatar.is-speaking::after {
  content: "";
  position: absolute;
  inset: -4px;
  border-radius: inherit;
  border: 2px solid #22c55e;
  animation: speak 2s ease-out infinite;
}

.mock-avatar.is-speaking::after {
  animation-delay: 1s;
}

@keyframes speak {
  from {
    transform: scale(1);
    opacity: 0.9;
  }
  to {
    transform: scale(1.45);
    opacity: 0;
  }
}

.mock-name i {
  font-size: 0.6rem;
  margin-right: 0.3rem;
  color: #4ade80;
}

.mock-name i.pi-volume-off {
  color: #f87171;
}

.mock-name {
  position: absolute;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  left: 0.5rem;
  bottom: 0.5rem;
  padding: 0.15rem 0.5rem;
  border-radius: 0.4rem;
  font-size: 0.7rem;
  color: #fff;
  background: rgb(15 23 42 / 0.65);
}

.mock-tools {
  display: flex;
  justify-content: center;
  gap: 0.6rem;
  padding: 0.75rem;
}

.mock-tools i {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 9999px;
  @apply bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-200;
  font-size: 0.9rem;
}

.mock-tools .mock-leave {
  @apply bg-red-500 text-white dark:bg-red-500 dark:text-white;
}

.float-card {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.8rem 1rem;
  border-radius: 1rem;
  font-size: 0.9rem;
  @apply bg-white dark:bg-slate-800;
  border: 1px solid var(--surface-border);
  box-shadow: 0 24px 40px -20px rgb(15 23 42 / 0.4);
  animation: float 6s ease-in-out infinite;
}

.float-card small,
.float-card b {
  display: block;
  line-height: 1.3;
}

.float-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border-radius: 0.75rem;
  color: #fff;
}

.float-score {
  font-weight: 700;
  font-size: 1.1rem;
  color: #22c55e;
}

.float-task {
  left: -1rem;
  bottom: 0.5rem;
  max-width: 300px;
}

.float-attendance {
  flex-direction: column;
  align-items: flex-start;
  gap: 0.35rem;
  right: -0.5rem;
  top: 0;
  animation-delay: -2s;
}

.float-next {
  right: 1rem;
  bottom: -1.25rem;
  animation-delay: -4s;
}

.mini-bars {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 30px;
}

.mini-bars i {
  width: 7px;
  border-radius: 3px;
  background: rgb(var(--corp));
  opacity: 0.85;
}

@keyframes float {
  50% {
    transform: translateY(-8px);
  }
}

@media (max-width: 640px) {
  .mock-tile-main {
    min-height: 160px;
  }
  .mock-side .mock-tile {
    min-height: 70px;
  }
  .mock-avatar-lg {
    width: 64px;
    height: 64px;
    font-size: 1.5rem;
  }
  .mock-side .mock-avatar {
    width: 26px;
    height: 26px;
    font-size: 0.75rem;
  }
  .float-attendance,
  .float-next {
    display: none;
  }
  .float-task {
    left: 0.5rem;
    right: 0.5rem;
    max-width: none;
    bottom: 0;
  }
  .mock-window {
    transform: none;
  }
}

/* Цифры */
.stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
  margin-top: 3.5rem;
}

@media (min-width: 768px) {
  .stats {
    grid-template-columns: repeat(4, 1fr);
  }
}

.stat {
  padding: 1.25rem;
  border-radius: 1rem;
  @apply bg-white/70 dark:bg-slate-800/70;
  border: 1px solid var(--surface-border);
  backdrop-filter: blur(6px);
}

.stat b {
  display: block;
  font-size: 2rem;
  line-height: 1.1;
  font-family: var(--font-title, "Roboto", sans-serif);
  color: rgb(var(--corp));
}

.stat span {
  font-size: 0.9rem;
  @apply text-slate-500 dark:text-slate-400;
}

/* ---------- Секции ---------- */
.section,
#demo {
  scroll-margin-top: 64px;
}

.section {
  padding-top: 5rem;
  padding-bottom: 5rem;
}

.section-tint {
  @apply bg-slate-50 dark:bg-slate-900/60;
}

.section-head {
  text-align: center;
  max-width: 44rem;
  margin: 0 auto 3rem;
}

.section-head h2,
.split-text h2 {
  font-size: clamp(1.8rem, 3.4vw, 2.5rem);
}

.section-head p {
  font-size: 1.1rem;
  @apply text-slate-500 dark:text-slate-400;
}

.kicker {
  display: inline-block;
  margin-bottom: 0.75rem;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgb(var(--corp));
}

.check-list {
  list-style: none;
  padding: 0;
  margin: 1rem 0 0;
  display: grid;
  gap: 0.6rem;
}

.check-list li {
  display: flex;
  gap: 0.6rem;
  align-items: baseline;
}

.check-list li i {
  flex-shrink: 0;
  font-size: 0.7rem;
  padding: 0.3rem;
  border-radius: 9999px;
  color: #16a34a;
  background: rgb(34 197 94 / 0.15);
  transform: translateY(1px);
}

/* Кому подойдёт */
.audience {
  display: grid;
  gap: 1.5rem;
}

@media (min-width: 1024px) {
  .audience {
    grid-template-columns: repeat(3, 1fr);
  }
}

.audience-card {
  display: flex;
  flex-direction: column;
  padding: 2rem;
  transition: transform 0.3s ease, box-shadow 0.3s ease, opacity 0.7s ease;
}

.audience-card:hover {
  transform: translateY(-4px);
}

.audience-card-main {
  border: 1px solid rgb(var(--corp) / 0.35) !important;
}

.audience-icon {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 1rem;
  font-size: 1.3rem;
  color: #fff;
  background: linear-gradient(135deg, rgb(var(--corp)), #8b5cf6);
  margin-bottom: 1.25rem;
}

/* Возможности */
.features {
  display: grid;
  gap: 1.25rem;
}

@media (min-width: 640px) {
  .features {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .features {
    grid-template-columns: repeat(3, 1fr);
  }
}

.feature {
  padding: 1.75rem;
  border-radius: 1.25rem;
  @apply bg-white dark:bg-slate-800;
  border: 1px solid var(--surface-border);
  transition: transform 0.3s ease, border-color 0.3s ease, opacity 0.7s ease;
}

.feature:hover {
  transform: translateY(-4px);
  border-color: rgb(var(--corp) / 0.4);
}

.feature p {
  margin-bottom: 0;
  @apply text-slate-500 dark:text-slate-400;
}

.feature h4 {
  margin-bottom: 0.5rem;
}

.feature-icon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 0.9rem;
  font-size: 1.15rem;
  color: rgb(var(--fc, var(--corp)));
  background: rgb(var(--fc, var(--corp)) / 0.12);
  margin-bottom: 1rem;
  transition: background 0.3s ease, color 0.3s ease, transform 0.3s ease;
}

.feature:hover .feature-icon {
  color: #fff;
  background: rgb(var(--fc, var(--corp)));
  transform: rotate(-6deg) scale(1.05);
}

/* Блоки «текст + картинка» */
.split {
  display: grid;
  gap: 3rem;
  align-items: center;
}

@media (min-width: 1024px) {
  .split {
    grid-template-columns: 1fr 1fr;
    gap: 4rem;
  }
  .split-reverse > :first-child {
    order: 2;
  }
}

/* Первый экран: ссылка на «Уроки с ИИ» */
.ai-new-link {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: -0.75rem 0 1.75rem;
  font-size: 0.95rem;
  font-weight: 500;
  color: rgb(var(--corp));
}

.ai-new-link i {
  font-size: 0.75rem;
  transition: transform 0.2s ease;
}

.ai-new-link:hover i {
  transform: translateX(3px);
}

.ai-new-badge {
  padding: 0.15rem 0.55rem;
  border-radius: 9999px;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #fff;
  background: linear-gradient(90deg, rgb(var(--corp)), #8b5cf6);
}

/* Уроки с ИИ */
.section-ai {
  scroll-margin-top: 4rem;
  background:
    radial-gradient(60% 70% at 90% 20%, rgb(139 92 246 / 0.1), transparent 70%),
    radial-gradient(50% 60% at 10% 90%, rgb(var(--corp) / 0.08), transparent 70%);
}

.ai-mock {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  padding: 1.5rem;
}

.ai-mock-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.ai-mock-head i,
.ai-mock-hints i {
  color: rgb(var(--corp));
}

.ai-mock-pill {
  padding: 0.2rem 0.65rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  @apply bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300;
}

.ai-mock-topic {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0.6rem 0.9rem;
  border-radius: 0.75rem;
  border: 1px solid rgb(var(--corp) / 0.45);
  box-shadow: 0 0 0 3px rgb(var(--corp) / 0.1);
}

.ai-mock-topic small,
.ai-mock-hints small,
.ai-mock-word small,
.ai-mock-task small,
.ai-mock-foot small {
  font-size: 0.75rem;
  @apply text-slate-500 dark:text-slate-400;
}

/* Тема «печатается» */
.ai-mock-typed {
  display: inline-block;
  width: max-content;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  font-weight: 500;
  border-right: 2px solid rgb(var(--corp));
  animation: ai-type 1.6s steps(12) 0.3s both, ai-caret 0.9s step-end infinite;
}

@keyframes ai-type {
  from { max-width: 0; }
  to { max-width: 100%; }
}

@keyframes ai-caret {
  50% { border-color: transparent; }
}

.ai-mock-hints {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.ai-mock-hints span {
  padding: 0.15rem 0.6rem;
  border-radius: 9999px;
  font-size: 0.78rem;
  border: 1px solid var(--surface-border);
}

.ai-mock-tabs {
  display: flex;
  gap: 0.25rem;
  padding: 0.25rem;
  border-radius: 0.9rem;
  font-size: 0.85rem;
  font-weight: 500;
  @apply bg-slate-100 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400;
}

.ai-mock-tabs span {
  padding: 0.35rem 0.75rem;
  border-radius: 0.65rem;
}

.ai-mock-tabs span.active {
  @apply bg-white dark:bg-slate-700 text-slate-900 dark:text-white;
  box-shadow: 0 4px 12px -8px rgb(15 23 42 / 0.4);
}

.ai-mock-tabs em {
  font-style: normal;
  font-size: 0.72rem;
  opacity: 0.7;
}

.ai-mock-words {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
}

.ai-mock-word,
.ai-mock-task {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.55rem 0.7rem;
  border-radius: 0.75rem;
  border: 1px solid var(--surface-border);
  animation: ai-pop 0.5s ease both;
}

.ai-mock-word b,
.ai-mock-task b {
  font-size: 0.9rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ai-mock-pic {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.6rem;
  font-size: 1.25rem;
  background: rgb(var(--corp) / 0.08);
}

.ai-mock-tasks {
  display: grid;
  gap: 0.5rem;
}

.ai-mock-num {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 1.6rem;
  height: 1.6rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  color: rgb(var(--corp));
  background: rgb(var(--corp) / 0.1);
}

@keyframes ai-pop {
  from { opacity: 0; transform: translateY(8px) scale(0.98); }
  to { opacity: 1; transform: none; }
}

.ai-mock-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding-top: 0.9rem;
  border-top: 1px solid var(--surface-border);
}

.ai-mock-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1rem;
  border-radius: 0.75rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: #fff;
  background: rgb(var(--corp));
}

/* Облако заданий */
.task-cloud {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.7rem;
}

.task-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 1rem;
  border-radius: 9999px;
  font-size: 0.92rem;
  font-weight: 500;
  @apply bg-white dark:bg-slate-800;
  border: 1px solid var(--surface-border);
  box-shadow: 0 10px 24px -18px rgb(15 23 42 / 0.4);
  animation: float 7s ease-in-out infinite;
}

.task-chip i {
  color: rgb(var(--corp));
}

.task-chip:nth-child(3n + 1) i {
  color: #22c55e;
}

.task-chip:nth-child(3n + 2) i {
  color: #8b5cf6;
}

/* Онлайн-урок */
.lesson-points {
  display: grid;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

@media (min-width: 640px) {
  .lesson-points {
    grid-template-columns: repeat(2, 1fr);
  }
}

.lesson-point {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.8rem 1rem;
  border-radius: 0.9rem;
  @apply bg-white dark:bg-slate-800;
  border: 1px solid var(--surface-border);
}

.lesson-point i {
  color: rgb(var(--corp));
}

.board-mock {
  padding: 1.5rem;
}

.board-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.board-avatars {
  display: flex;
  align-items: center;
}

.board-avatars span,
.board-avatars em {
  width: 32px;
  height: 32px;
  margin-left: -8px;
  border-radius: 9999px;
  background-size: cover;
  background-position: center;
  border: 2px solid var(--surface-border);
}

.board-avatars em {
  display: grid;
  place-items: center;
  font-style: normal;
  font-size: 0.75rem;
  font-weight: 600;
  @apply bg-slate-100 dark:bg-slate-700;
}

.board-body {
  position: relative;
  padding: 1.75rem 1.25rem 2.5rem;
  border-radius: 1rem;
  background-color: #fffdf5;
  background-image: radial-gradient(rgb(148 163 184 / 0.35) 1px, transparent 1px);
  background-size: 18px 18px;
  color: #0f172a;
}

:global(.dark .board-body) {
  background-color: #1e293b;
  color: #e2e8f0;
}

.board-sentence {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  font-size: 1.3rem;
  font-weight: 500;
  margin-bottom: 1.25rem;
}

.word-gap {
  color: rgb(var(--corp));
  letter-spacing: 0.1em;
}

.board-options {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.opt {
  padding: 0.4rem 0.9rem;
  border-radius: 0.6rem;
  font-weight: 500;
  border: 2px dashed rgb(148 163 184 / 0.6);
}

.opt-right {
  border: 2px solid #22c55e;
  background: rgb(34 197 94 / 0.12);
  color: #16a34a;
}

.board-scribble {
  position: absolute;
  right: 1rem;
  bottom: 0.5rem;
  width: 140px;
  color: #f97316;
  stroke-dasharray: 320;
  stroke-dashoffset: 320;
  animation: draw 1.6s 1s ease forwards;
}

@keyframes draw {
  to {
    stroke-dashoffset: 0;
  }
}

.board-chat {
  display: grid;
  gap: 0.5rem;
  margin-top: 1rem;
}

.bubble {
  width: fit-content;
  max-width: 85%;
  padding: 0.55rem 0.9rem;
  border-radius: 1rem 1rem 1rem 0.3rem;
  font-size: 0.9rem;
  @apply bg-slate-100 dark:bg-slate-700;
}

.bubble-me {
  justify-self: end;
  border-radius: 1rem 1rem 0.3rem 1rem;
  color: #fff;
  background: rgb(var(--corp));
}

/* Успеваемость */
.table-mock {
  padding: 1.5rem;
}

.table-mock-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.xl-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.7rem;
  border-radius: 0.6rem;
  font-size: 0.8rem;
  font-weight: 500;
  color: #16a34a;
  background: rgb(34 197 94 / 0.12);
}

.table-mock-row {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr 1.2fr;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 0.25rem;
  font-size: 0.92rem;
  border-top: 1px solid var(--surface-border);
}

.table-mock-th {
  border-top: 0;
  font-size: 0.78rem;
  @apply text-slate-500 dark:text-slate-400;
}

.chip {
  display: inline-block;
  min-width: 3.2rem;
  text-align: center;
  padding: 0.15rem 0.5rem;
  border-radius: 9999px;
  font-style: normal;
  font-weight: 600;
  font-size: 0.82rem;
}

.chip-good {
  color: #15803d;
  background: rgb(34 197 94 / 0.15);
}

.chip-warn {
  color: #a16207;
  background: rgb(234 179 8 / 0.18);
}

.chip-bad {
  color: #b91c1c;
  background: rgb(239 68 68 / 0.14);
}

:global(.dark .chip-good) {
  color: #4ade80;
}

:global(.dark .chip-warn) {
  color: #facc15;
}

:global(.dark .chip-bad) {
  color: #f87171;
}

.prog {
  height: 8px;
  border-radius: 9999px;
  overflow: hidden;
  @apply bg-slate-100 dark:bg-slate-700;
}

.prog i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, rgb(var(--corp)), #8b5cf6);
}

@media (max-width: 480px) {
  .table-mock-row {
    grid-template-columns: 1.4fr 1fr 1fr;
  }
  .table-mock-row > :last-child {
    display: none;
  }
}

/* Шаги */
.steps-row {
  display: grid;
  gap: 1.5rem;
  counter-reset: step;
}

@media (min-width: 768px) {
  .steps-row {
    grid-template-columns: repeat(3, 1fr);
  }
}

.step-card {
  position: relative;
  padding: 2rem 1.75rem;
  border-radius: 1.25rem;
  @apply bg-white dark:bg-slate-800;
  border: 1px solid var(--surface-border);
}

.step-num {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 9999px;
  margin-bottom: 1rem;
  font-weight: 700;
  font-size: 1.1rem;
  color: #fff;
  background: rgb(var(--corp));
  box-shadow: 0 0 0 6px rgb(var(--corp) / 0.15);
}

/* Видео */
.video-frame {
  max-width: 900px;
  margin: 0 auto;
  border-radius: 1.25rem;
  overflow: hidden;
  box-shadow: 0 40px 80px -40px rgb(15 23 42 / 0.5);
}

.video-placeholder {
  aspect-ratio: 16 / 9;
  background: #0b1120;
}

/* Вопросы */
.faq-wrap {
  max-width: 820px;
}

.faq {
  display: grid;
  gap: 0.75rem;
}

.faq-item {
  border-radius: 1rem;
  @apply bg-white dark:bg-slate-800;
  border: 1px solid var(--surface-border);
}

.faq-item summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.1rem 1.4rem;
  font-weight: 500;
  font-size: 1.05rem;
  cursor: pointer;
  list-style: none;
}

.faq-item summary::-webkit-details-marker {
  display: none;
}

.faq-item summary i {
  flex-shrink: 0;
  font-size: 0.8rem;
  color: rgb(var(--corp));
  transition: transform 0.25s ease;
}

.faq-item[open] summary i {
  transform: rotate(45deg);
}

.faq-item p {
  padding: 0 1.4rem 1.2rem;
  margin: 0;
  @apply text-slate-500 dark:text-slate-400;
}

/* Заявка */
.cta {
  position: relative;
  overflow: hidden;
  text-align: center;
  padding: 3.5rem 1.5rem;
  border-radius: 2rem;
  color: #fff;
  background: linear-gradient(135deg, rgb(var(--corp)), #6d28d9);
  box-shadow: 0 40px 80px -40px rgb(var(--corp) / 0.8);
}

.cta h2 {
  font-size: clamp(1.8rem, 3.4vw, 2.6rem);
  position: relative;
}

.cta p {
  position: relative;
  font-size: 1.1rem;
  max-width: 36rem;
  margin: 0 auto 2rem;
  opacity: 0.9;
}

.cta .btn-wrap {
  position: relative;
}

.cta-glow {
  position: absolute;
  width: 480px;
  height: 480px;
  right: -160px;
  top: -220px;
  border-radius: 9999px;
  background: rgb(255 255 255 / 0.15);
  filter: blur(10px);
}

.cta-outline {
  color: #fff;
  border: 1px solid rgb(255 255 255 / 0.6);
  background: transparent;
}

.cta-outline:hover {
  color: #fff;
  background: rgb(255 255 255 / 0.12);
}

/* Появление при прокрутке */
.reveal {
  opacity: 0;
  transform: translateY(24px);
  transition: opacity 0.7s ease, transform 0.7s ease;
}

.reveal.is-visible {
  opacity: 1;
  transform: none;
}

@media (prefers-reduced-motion: reduce) {
  .blob,
  .mock-avatar::before,
  .mock-avatar::after,
  .float-card,
  .task-chip,
  .mock-live i,
  .ai-mock-typed,
  .ai-mock-word,
  .ai-mock-task {
    animation: none;
  }
}
</style>
