<template>
  <!-- Правая панель страниц входа. На поддомене — школа в её цветах,
       иначе — EasySpeak: мини-урок с участниками и что умеет платформа -->
  <client-only>
    <div class="auth-aside-panel" :class="{ 'is-school': school }">
      <div class="auth-aside-glow" aria-hidden="true"></div>

      <!-- ===== Школа ===== -->
      <div v-if="school" class="auth-aside-body">
        <div class="auth-aside-school-mark">
          <!-- Подложка всегда светлая — берём логотип для светлой темы -->
          <img v-if="schoolStore.logoUrl" :src="schoolStore.logoUrl" alt="" />
          <span v-else class="auth-aside-initials">{{ initials }}</span>
        </div>

        <p class="auth-aside-kicker">{{ $t("auth_layout.school.welcome") }}</p>
        <h2 class="auth-aside-title">{{ schoolName }}</h2>
        <p class="auth-aside-text">{{ $t("auth_layout.school.text") }}</p>

        <ul class="auth-aside-points">
          <li v-for="point in schoolPoints" :key="point.key">
            <span class="auth-aside-point-icon"><i :class="point.icon"></i></span>
            {{ $t(`auth_layout.school.points.${point.key}`) }}
          </li>
        </ul>

        <p class="auth-aside-powered">{{ $t("auth_layout.powered_by") }}</p>
      </div>

      <!-- ===== EasySpeak ===== -->
      <div v-else class="auth-aside-body">
        <h2 class="auth-aside-title">
          {{ $t(isRegister ? "auth_layout.main.register_title" : "auth_layout.main.login_title") }}
        </h2>
        <p class="auth-aside-text">{{ $t("auth_layout.main.text") }}</p>

        <!-- Мини-урок: учитель и ученики, как в макете на главной -->
        <div class="auth-call">
          <div class="auth-call-bar">
            <span></span><span></span><span></span>
            <b>{{ $t("pages.home.hero.mock.lesson") }}</b>
            <em><i></i>{{ $t("pages.home.hero.mock.live") }}</em>
          </div>
          <div class="auth-call-stage">
            <div class="auth-call-tile is-main">
              <img src="/images/conference/people/mentor.webp" alt="" width="900" height="675" />
              <span class="auth-call-name">
                <i class="pi pi-microphone"></i>{{ $t("pages.home.hero.mock.teacher") }}
              </span>
            </div>
            <div class="auth-call-side">
              <div class="auth-call-tile">
                <img src="/images/conference/people/girl.webp" alt="" width="480" height="360" />
                <span class="auth-call-name"><i class="pi pi-microphone"></i>Айгерім</span>
              </div>
              <div class="auth-call-tile">
                <img src="/images/conference/people/boy.webp" alt="" width="480" height="360" />
                <span class="auth-call-name"><i class="pi pi-volume-off is-muted"></i>Даниял</span>
              </div>
            </div>
          </div>

          <div class="auth-call-chip">
            <span class="auth-call-chip-icon"><i class="pi pi-check"></i></span>
            <span class="flex flex-col">
              <small>{{ $t("pages.home.hero.mock.task_done") }}</small>
              <b>{{ $t("pages.home.hero.mock.task_name") }}</b>
            </span>
            <span class="auth-call-score">92%</span>
          </div>
        </div>

        <ul class="auth-aside-points">
          <li v-for="point in mainPoints" :key="point.key">
            <span class="auth-aside-point-icon"><i :class="point.icon"></i></span>
            {{ $t(`auth_layout.main.points.${point.key}`) }}
          </li>
        </ul>

        <p v-if="isRegister" class="auth-aside-trial">
          <i class="pi pi-gift" aria-hidden="true"></i>
          {{ $t("auth_layout.main.trial") }}
        </p>
      </div>
    </div>
  </client-only>
</template>

<script setup>
import { decodeEntities } from "../../utils/decodeEntities";
import { isSubdomain } from "../../utils/isSubdomain";

const schoolStore = useSchoolStore();
const route = useRoute();

// Школа — только на её поддомене (и не школа самой платформы)
const onSubdomain = ref(false);
onMounted(() => {
  onSubdomain.value = isSubdomain();
});

const school = computed(
  () => onSubdomain.value && schoolStore.schoolData && !schoolStore.isAiSchoolDomain,
);

const schoolName = computed(() => decodeEntities(schoolStore.schoolData?.school_name || ""));

const initials = computed(() => {
  const words = schoolName.value.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] || "").slice(0, 2);
  return letters.toUpperCase();
});

const isRegister = computed(() => route.path.includes("/auth/register"));

const mainPoints = [
  { key: "lessons", icon: "pi pi-video" },
  { key: "tasks", icon: "pi pi-th-large" },
  { key: "progress", icon: "pi pi-chart-line" },
];

const schoolPoints = [
  { key: "lessons", icon: "pi pi-video" },
  { key: "tasks", icon: "pi pi-pencil" },
  { key: "progress", icon: "pi pi-calendar" },
];
</script>
