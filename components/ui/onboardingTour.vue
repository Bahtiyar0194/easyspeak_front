<template>
  <Teleport to="body">
    <!-- Ждём, пока пользователь сделает действие (сохранит форму, страница
         загрузится): страница доступна целиком, внизу — плашка -->
    <div v-if="current && waiting" class="tour-waiting" role="status">
      <span class="tour-waiting-dot" aria-hidden="true"></span>
      <span class="flex-1 min-w-0">{{ $t("guide.waiting") }}</span>
      <button type="button" class="btn btn-light btn-sm" @click="skip()">
        {{ $t("guide.stop") }}
      </button>
    </div>

    <div v-else-if="current" class="tour-layer">
      <!-- Затемнение — четыре панели вокруг подсвеченного элемента: сам элемент
           остаётся доступным (можно нажать кнопку, ввести текст в поле) -->
      <template v-if="rect">
        <div class="tour-shade" :style="shade.top"></div>
        <div class="tour-shade" :style="shade.bottom"></div>
        <div class="tour-shade" :style="shade.left"></div>
        <div class="tour-shade" :style="shade.right"></div>
        <div
          class="tour-spotlight"
          :style="{
            top: rect.top + 'px',
            left: rect.left + 'px',
            width: rect.width + 'px',
            height: rect.height + 'px',
          }"
          aria-hidden="true"
        ></div>
      </template>
      <div v-else class="tour-shade inset-0"></div>

      <div
        class="tour-popover"
        :class="{ centered: !rect }"
        :style="popoverStyle"
        role="dialog"
        aria-labelledby="tour-title"
      >
        <div class="flex items-start gap-3">
          <h4 id="tour-title" class="tour-title">
            {{ $t(textKey + ".title") }}
          </h4>
          <button
            type="button"
            class="tour-close"
            :title="$t('guide.stop')"
            :aria-label="$t('guide.stop')"
            @click="skip()"
          >
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
        <p class="tour-text">{{ $t(textKey + ".text") }}</p>

        <div class="tour-footer">
          <span v-if="total > 1" class="tour-counter">
            {{ $t("guide.step_of", { n: stepIndex + 1, total }) }}
          </span>
          <div class="btn-wrap ml-auto">
            <button
              v-if="canGoBack"
              type="button"
              class="btn btn-light btn-sm"
              @click="go(stepIndex - 1)"
            >
              {{ $t("guide.back") }}
            </button>
            <!-- Шаг «нажмите на кнопку» — без «Далее»: дальше по нажатию -->
            <span v-if="current.click && rect" class="tour-hint">
              <i class="pi pi-arrow-up-left" aria-hidden="true"></i>
              {{ $t("guide.click_it") }}
            </span>
            <button
              v-else
              ref="nextRef"
              type="button"
              class="btn btn-primary btn-sm"
              @click="next()"
            >
              {{ isLast ? $t("guide.done") : $t("guide.next") }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ONBOARDING_TOURS, useOnboarding } from "~/composables/useOnboarding";

const { activeTour, finishTour } = useOnboarding();
const route = useRoute();

const PADDING = 6;
const GAP = 12;
const WAIT_MS = 5000;

const rect = ref(null);
const targetEl = ref(null);
const nextRef = ref(null);
const waiting = ref(false);
const viewport = ref({ w: 0, h: 0 });

const tour = computed(() =>
  activeTour.value ? ONBOARDING_TOURS[activeTour.value.name] : null,
);
// Шаги этого запуска: без optional-шагов, кнопок которых нет на экране
const steps = computed(() => activeTour.value?.steps || tour.value?.steps || []);
const stepIndex = computed(() => activeTour.value?.step ?? 0);
const total = computed(() => steps.value.length);
const current = computed(() => steps.value[stepIndex.value] ?? null);
const isLast = computed(() => stepIndex.value === total.value - 1);
const textKey = computed(
  () => `guide.${activeTour.value?.name}.${current.value?.key}`,
);

// Назад — только в пределах того, что ещё на экране: к шагу до действия
// (до открытия формы, до сохранения) не вернуться
const canGoBack = computed(
  () =>
    stepIndex.value > 0 &&
    !current.value?.wait &&
    !steps.value[stepIndex.value - 1]?.click,
);

const shade = computed(() => {
  const r = rect.value;
  if (!r) return {};
  const px = (v) => Math.max(0, v) + "px";
  return {
    top: { top: 0, left: 0, right: 0, height: px(r.top) },
    bottom: { top: px(r.top + r.height), left: 0, right: 0, bottom: 0 },
    left: { top: px(r.top), left: 0, width: px(r.left), height: px(r.height) },
    right: { top: px(r.top), left: px(r.left + r.width), right: 0, height: px(r.height) },
  };
});

// Окно подсказки: под элементом, если снизу хватает места, иначе над ним
const popoverStyle = computed(() => {
  if (!rect.value) return {};
  const { w, h } = viewport.value;
  const width = Math.min(360, w - 32);
  const left = Math.min(
    Math.max(16, rect.value.left + rect.value.width / 2 - width / 2),
    w - 16 - width,
  );
  const below = h - (rect.value.top + rect.value.height);
  if (below >= 200) {
    return { width: width + "px", left: left + "px", top: rect.value.top + rect.value.height + GAP + "px" };
  }
  if (rect.value.top >= 200) {
    return { width: width + "px", left: left + "px", bottom: h - rect.value.top + GAP + "px" };
  }
  // Элемент почти на весь экран — окно внизу экрана
  return { width: width + "px", left: left + "px", bottom: "16px" };
});

// Видимый элемент: есть на странице, не скрыт и не внутри закрытого окна
// (закрытые модалки остаются в разметке с атрибутом inert)
const findTarget = (name) => {
  const els = document.querySelectorAll(`[data-tour="${name}"]`);
  for (const el of els) {
    if (el.getClientRects().length && !el.closest("[inert]")) return el;
  }
  return null;
};

let showToken = 0;

// Ждём элемент: обычный шаг — до 5 секунд (потом окно по центру),
// шаг wait — пока не появится или инструкцию не закроют
const waitForTarget = (name, forever, token) =>
  new Promise((resolve) => {
    const started = Date.now();
    const tick = () => {
      if (token !== showToken) return resolve(null);
      const el = findTarget(name);
      if (el) return resolve(el);
      if (!forever && Date.now() - started > WAIT_MS) return resolve(null);
      if (forever && Date.now() - started > 600) waiting.value = true;
      setTimeout(tick, 150);
    };
    tick();
  });

const measure = () => {
  viewport.value = { w: window.innerWidth, h: window.innerHeight };
  if (!targetEl.value || !targetEl.value.isConnected) {
    rect.value = null;
    return;
  }
  const r = targetEl.value.getBoundingClientRect();
  rect.value = {
    top: r.top - PADDING,
    left: r.left - PADDING,
    width: r.width + PADDING * 2,
    height: r.height + PADDING * 2,
  };
};

const showStep = async () => {
  const token = ++showToken;
  targetEl.value = null;
  rect.value = null;
  waiting.value = false;
  viewport.value = { w: window.innerWidth, h: window.innerHeight };
  const step = current.value;
  if (!step) return;

  if (step.target) {
    const el = await waitForTarget(step.target, !!step.wait, token);
    if (token !== showToken) return; // пока ждали, шаг сменился
    waiting.value = false;
    if (el) {
      targetEl.value = el;
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      measure();
      // после прокрутки и анимации открытия окна — точное положение
      setTimeout(() => token === showToken && measure(), 350);
    }
  }
  await nextTick();
  nextRef.value?.focus({ preventScroll: true });
};

const go = (index) => {
  if (!activeTour.value) return;
  activeTour.value = { ...activeTour.value, step: index };
};

const next = () => {
  if (isLast.value) finishTour(true);
  else go(stepIndex.value + 1);
};

const skip = () => finishTour(false);

// Нажали на подсвеченный элемент: шаг click — дальше; последний шаг — готово.
// Обработчик в фазе перехвата, нажатие при этом доходит до элемента как обычно
const onDocumentClick = (event) => {
  if (!activeTour.value || waiting.value || !targetEl.value) return;
  if (!targetEl.value.contains(event.target)) return;
  if (isLast.value) {
    finishTour(true);
  } else if (current.value?.click) {
    setTimeout(() => go(stepIndex.value + 1), 0);
  }
};

// Esc закрывает подсказку (а не окно под ней)
const onKeydown = (event) => {
  if (!activeTour.value || waiting.value || event.key !== "Escape") return;
  event.preventDefault();
  event.stopImmediatePropagation();
  skip();
};

watch(
  () => [activeTour.value?.name, activeTour.value?.step],
  () => {
    if (activeTour.value) showStep();
    else {
      showToken++;
      targetEl.value = null;
      rect.value = null;
      waiting.value = false;
    }
  },
);

// Ушли с раздела инструкции (через меню и т. п.) — закрываем её
watch(
  () => route.path,
  (path) => {
    if (activeTour.value && tour.value && !path.includes(tour.value.scope)) {
      finishTour(false);
    }
  },
);

onMounted(() => {
  window.addEventListener("resize", measure);
  window.addEventListener("scroll", measure, true);
  window.addEventListener("keydown", onKeydown, true);
  document.addEventListener("click", onDocumentClick, true);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", measure);
  window.removeEventListener("scroll", measure, true);
  window.removeEventListener("keydown", onKeydown, true);
  document.removeEventListener("click", onDocumentClick, true);
});
</script>
