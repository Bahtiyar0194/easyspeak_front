<template>
  <loader v-if="pending" :className="'full-overlay'" :showPendingText="true" />
  <div class="relative flex flex-col min-h-screen">
    <header class="site-header" :class="{ 'is-scrolled': scrolled, 'menu-open': menuOpen }">
      <div class="header-inner px-4 lg:px-12">
        <nuxt-link :to="localePath('/')" class="shrink-0" @click="menuOpen = false">
          <div class="logo">
            <img class="w-28 logo-light" src="~/public/images/logo-light.svg" :alt="$contacts.name" />
            <img class="w-28 logo-dark" src="~/public/images/logo-dark.svg" :alt="$contacts.name" />
          </div>
        </nuxt-link>

        <nav class="header-nav" :aria-label="$t('header.menu')">
          <nuxt-link
            v-for="item in navItems"
            :key="item.key"
            :to="item.to"
            class="header-link"
          >
            {{ $t(item.label) }}
          </nuxt-link>
        </nav>

        <div class="header-actions flex items-center gap-2">
          <div class="db__header__tools header-tools">
            <themeSwitcher />
            <selectLocale />
          </div>
          <a v-if="!authUser" :href="registerUrl" class="btn btn-light header-cta">
            {{ $t("pages.home.hero.create_school") }}
          </a>
          <authUserMenu :showAuthMenu="false" />
          <button
            type="button"
            class="header-burger"
            :aria-expanded="menuOpen"
            :aria-label="$t('header.menu')"
            @click="menuOpen = !menuOpen"
          >
            <i :class="menuOpen ? 'pi pi-times' : 'pi pi-bars'"></i>
          </button>
        </div>
      </div>

      <transition name="mobile-menu">
        <div v-if="menuOpen" class="mobile-menu px-4">
          <nuxt-link
            v-for="item in navItems"
            :key="item.key"
            :to="item.to"
            class="mobile-link"
            @click="menuOpen = false"
          >
            {{ $t(item.label) }}
            <i class="pi pi-angle-right"></i>
          </nuxt-link>
          <div class="mobile-tools">
            <span>{{ $t("header.settings") }}</span>
            <div class="db__header__tools">
              <themeSwitcher />
              <selectLocale />
            </div>
          </div>
          <a v-if="!authUser" :href="registerUrl" class="btn btn-primary w-full mt-3">
            <i class="pi pi-building"></i>
            {{ $t("pages.home.hero.create_school") }}
          </a>
        </div>
      </transition>
    </header>
    <div class="w-full flex-1">
      <div class="custom-grid">
        <div
          v-if="!isHome && !nuxtError"
          class="col-span-12 px-4 lg:px-12 pt-4"
        >
          <breadcrumb />
        </div>
        <div
          class="col-span-12"
          :class="!isHome && !nuxtError ? 'px-4 lg:px-12 py-6' : ''"
        >
          <!-- Страница (app.vue: NuxtLayout > NuxtPage) или страница ошибки (error.vue) -->
          <slot />
        </div>
      </div>
    </div>
    <footer class="site-footer shrink-0">
      <div class="footer-inner px-4 lg:px-12">
        <!-- Призыв -->
        <div v-if="!isHome" class="footer-cta">
          <div>
            <h3>{{ $t("footer.cta_title") }}</h3>
            <p>{{ $t("footer.cta_text") }}</p>
          </div>
          <div class="btn-wrap">
            <a :href="registerUrl" class="btn btn-primary !px-6">
              <i class="pi pi-building"></i>
              {{ $t("pages.home.hero.create_school") }}
            </a>
            <nuxt-link :to="localePath('/courses')" class="btn footer-btn-ghost !px-6">
              <i class="pi pi-book"></i>
              {{ $t("pages.courses.go_to_courses") }}
            </nuxt-link>
          </div>
        </div>

        <div class="footer-grid">
          <div class="footer-brand">
            <nuxt-link :to="localePath('/')" class="inline-block">
              <img class="w-36" src="~/public/images/logo-dark.svg" :alt="$contacts.name" />
            </nuxt-link>
            <p>{{ $t("footer.tagline") }}</p>
            <a
              href="https://astanahub.com"
              target="_blank"
              rel="noopener"
              class="footer-resident"
            >
              <img src="~/public/images/astana_hub/logo-full-inverted.svg" alt="Astana Hub" />
              <span>
                <b>{{ $t("footer.resident") }}</b>
                <small>{{ $t("footer.resident_text") }}</small>
              </span>
            </a>
            <div class="footer-social">
              <a :href="'tel:' + $contacts.phone" :title="$t('form.phone')"><i class="pi pi-phone"></i></a>
              <a :href="'mailto:' + $contacts.email" title="E-Mail"><i class="pi pi-envelope"></i></a>
              <a :href="$contacts.legal_address.map_link" target="_blank" rel="noopener" :title="$t('footer.map')"><i class="pi pi-map-marker"></i></a>
            </div>
          </div>

          <div>
            <h6>{{ $t("footer.platform") }}</h6>
            <ul>
              <li><nuxt-link :to="localePath('/courses')">{{ $t("pages.courses.title") }}</nuxt-link></li>
              <li><a :href="aiUrl">{{ $t("pages.home.hero.learn_ai") }}</a></li>
              <li><a :href="liveUrl">{{ $t("pages.home.hero.learn_live") }}</a></li>
              <li><a :href="registerUrl">{{ $t("footer.register") }}</a></li>
            </ul>
          </div>

          <div>
            <h6>{{ $t("documents") }}</h6>
            <ul>
              <li v-for="item in footerDocuments" :key="item">
                <nuxt-link :to="localePath('/' + item)">{{ $t("pages." + item + ".title") }}</nuxt-link>
              </li>
            </ul>
          </div>

          <div>
            <h6>{{ $t("contacts") }}</h6>
            <ul class="footer-contacts">
              <li>
                <i class="pi pi-phone"></i>
                <a :href="'tel:' + $contacts.phone">{{ $contacts.phone_format }}</a>
              </li>
              <li>
                <i class="pi pi-envelope"></i>
                <a :href="'mailto:' + $contacts.email">{{ $contacts.email }}</a>
              </li>
              <li>
                <i class="pi pi-map-marker"></i>
                <a :href="$contacts.legal_address.map_link" target="_blank" rel="noopener">
                  {{ $contacts.legal_address[locale] }}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h6>{{ $t("requisites") }}</h6>
            <ul class="footer-requisites">
              <li>{{ $contacts.legal_name[locale] }}</li>
              <li><span>{{ $t("form.bin") }}</span> {{ $contacts.bin }}</li>
              <li><span>{{ $t("form.card.bank") }}</span> {{ $contacts.bank.name[locale] }}</li>
              <li><span>{{ $t("form.bik") }}</span> {{ $contacts.bank.bik }}</li>
              <li><span>{{ $t("form.iik") }}</span> {{ $contacts.bank.iik }}</li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <span>
            © {{ new Date().getFullYear() }}
            <nuxt-link :to="localePath('/')">{{ $contacts.site_name }}</nuxt-link>
            — {{ $t("all_rights") }}
          </span>
          <div class="footer-pay">
            <span>{{ $t("footer.secure_payment") }}</span>
            <img src="~/public/images/payment/visa_alt.svg" alt="Visa" />
            <img src="~/public/images/payment/mastercard_alt.svg" alt="Mastercard" />
          </div>
        </div>
      </div>
    </footer>
    <client-only>
      <confirmDialog />
    </client-only>
  </div>
</template>
<script setup>
import breadcrumb from "../components/ui/breadcrumb.vue";
import loader from "../components/ui/loader.vue";
import themeSwitcher from "../components/ui/themeSwitcher.vue";
import selectLocale from "../components/ui/selectLocale.vue";
import authUserMenu from "../components/auth/authUserMenu.vue";
import confirmDialog from "../components/ui/confirmDialog.vue";
import { onMounted, onBeforeUnmount } from "vue";
import { splitLocalePath } from "~/utils/localeRoutes";

const route = useRoute();
const { $contacts } = useNuxtApp();
const { localeProperties } = useI18n();
const localePath = usePublicPath();

const pending = ref(true);

onMounted(() => {
  pending.value = false;
});

const authUser = useSanctumUser();

// Шапка с тенью после начала прокрутки, мобильное меню
const scrolled = ref(false);
const menuOpen = ref(false);
const onScroll = () => {
  scrolled.value = window.scrollY > 8;
};
onMounted(() => {
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
});
onBeforeUnmount(() => window.removeEventListener("scroll", onScroll));
watch(() => route.fullPath, () => (menuOpen.value = false));

const locale = computed(() => localeProperties.value.code);

// На главной свой призыв в конце страницы — второй в подвале не нужен
const isHome = computed(() => splitLocalePath(route.path).base === "/");
// Страница ошибки (error.vue) — без «хлебных крошек» и отступов страницы
const nuxtError = useError();

// Регистрация школы — на основном домене, учёба — в школах AI и EasySpeak
const registerUrl = "https://easyspeak.kz/auth/register";
const aiUrl = "https://ai.easyspeak.kz/auth/login";
const liveUrl = "https://easyspeak.kz/auth/login";

// Разделы главной (якоря) и каталог курсов
const navItems = computed(() => [
  { key: "features", label: "header.nav.features", to: localePath("/") + "#features" },
  { key: "ai", label: "header.nav.ai", to: localePath("/") + "#ai-lessons" },
  { key: "tasks", label: "header.nav.tasks", to: localePath("/") + "#tasks" },
  { key: "lesson", label: "header.nav.lesson", to: localePath("/") + "#lesson" },
  { key: "faq", label: "header.nav.faq", to: localePath("/") + "#faq" },
  { key: "courses", label: "pages.courses.title", to: localePath("/courses") },
]);

const footerDocuments = [
  "the-offer-agreement",
  "privacy-policy",
  "refund-policy",
];
</script>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 30;
  flex-shrink: 0;
  background: rgb(255 255 255 / 0.72);
  backdrop-filter: saturate(180%) blur(14px);
  -webkit-backdrop-filter: saturate(180%) blur(14px);
  border-bottom: 1px solid transparent;
  transition: box-shadow 0.25s ease, border-color 0.25s ease, background 0.25s ease;
}

:global(.dark .site-header) {
  background: rgb(15 23 42 / 0.72);
}

/* Без размытия (старый браузер или «уменьшить прозрачность») — сплошной фон */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .site-header {
    background: #fff;
  }
  :global(.dark .site-header) {
    background: #1e293b;
  }
}

@media (prefers-reduced-transparency: reduce) {
  .site-header {
    background: #fff;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
  :global(.dark .site-header) {
    background: #1e293b;
  }
}

.site-header.is-scrolled,
.site-header.menu-open {
  border-bottom-color: var(--surface-border);
  box-shadow: 0 10px 30px -20px rgb(15 23 42 / 0.35);
}

.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  height: 72px;
  transition: height 0.25s ease;
}

.is-scrolled .header-inner {
  height: 62px;
}

.header-nav {
  display: none;
  align-items: center;
  gap: 0.25rem;
}

@media (min-width: 1280px) {
  .header-nav {
    display: flex;
  }
}

.header-link {
  position: relative;
  padding: 0.45rem 0.8rem;
  border-radius: 0.7rem;
  font-weight: 500;
  font-size: 0.95rem;
  white-space: nowrap;
  @apply text-slate-600 dark:text-slate-300;
}

.header-link:hover {
  @apply text-slate-900 dark:text-white;
  background: var(--cell-tint);
}

.header-link.router-link-exact-active:not([href*="#"]) {
  color: rgb(var(--corp));
}

.header-cta {
  display: none;
}

/* Все кнопки справа одной высоты */
.header-actions {
  --hh: 38px;
}

.header-actions :deep(.db__header__tools) {
  height: var(--hh);
  padding: 2px;
  border-radius: 0.8rem;
}

.header-actions :deep(.header-icon-btn) {
  width: 32px;
  height: 32px;
  border-radius: 0.6rem;
}

.header-actions :deep(.header-icon-btn:not(.header-locale-btn)) {
  font-size: 1rem;
}

.header-actions :deep(.header-locale-btn) {
  width: auto;
  min-width: 32px;
  padding: 0 0.4rem;
}

.header-actions :deep(.btn) {
  height: var(--hh);
  padding-top: 0;
  padding-bottom: 0;
  font-size: 0.9rem;
  border-radius: 0.8rem;
}

.header-actions :deep(.user-menu-btn) {
  height: var(--hh);
  padding-top: 0;
  padding-bottom: 0;
  padding-left: 4px;
  border-radius: 0.8rem;
}

.header-burger {
  width: var(--hh) !important;
  height: var(--hh) !important;
  border-radius: 0.8rem !important;
}

/* На телефоне тема и язык — в меню, иначе шапка не помещается */
.header-tools {
  display: none;
}

@media (min-width: 640px) {
  .header-tools {
    display: flex;
  }
  .mobile-tools {
    display: none !important;
  }
}

.mobile-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.6rem 0.25rem;
  font-weight: 500;
  border-bottom: 1px solid var(--surface-border);
  @apply text-slate-700 dark:text-slate-200;
}

@media (min-width: 768px) {
  .header-cta {
    display: flex;
  }
}

.header-burger {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 0.9rem;
  border: 1px solid var(--surface-border);
  background: var(--cell-tint);
}

@media (min-width: 1280px) {
  .header-burger {
    display: none;
  }
}

.mobile-menu {
  padding-bottom: 1rem;
  border-top: 1px solid var(--surface-border);
}

@media (min-width: 1280px) {
  .mobile-menu {
    display: none;
  }
}

.mobile-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.85rem 0.25rem;
  font-weight: 500;
  border-bottom: 1px solid var(--surface-border);
  @apply text-slate-700 dark:text-slate-200;
}

.mobile-link i {
  @apply text-slate-400;
}

.mobile-menu-enter-active,
.mobile-menu-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.mobile-menu-enter-from,
.mobile-menu-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.site-footer {
  position: relative;
  color: #cbd5e1;
  background: #0b1120;
  overflow: hidden;
}

.site-footer::before {
  content: "";
  position: absolute;
  width: 600px;
  height: 600px;
  top: -380px;
  left: 50%;
  transform: translateX(-50%);
  border-radius: 9999px;
  background: rgb(var(--corp) / 0.25);
  filter: blur(120px);
  pointer-events: none;
}

.footer-inner {
  position: relative;
  max-width: calc(1200px + 6rem);
  margin: 0 auto;
  padding-top: 3.5rem;
  padding-bottom: 1.5rem;
}

.footer-cta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  padding: 1.75rem 2rem;
  margin-bottom: 3.5rem;
  border-radius: 1.5rem;
  background: linear-gradient(135deg, rgb(var(--corp) / 0.25), rgb(139 92 246 / 0.2));
  border: 1px solid rgb(255 255 255 / 0.08);
}

.footer-cta h3 {
  color: #fff;
  margin-bottom: 0.35rem;
}

.footer-cta p {
  margin: 0;
  color: #94a3b8;
}

.footer-btn-ghost {
  color: #fff;
  border: 1px solid rgb(255 255 255 / 0.25);
  background: rgb(255 255 255 / 0.04);
}

.footer-btn-ghost:hover {
  color: #fff;
  background: rgb(255 255 255 / 0.1);
}

.footer-grid {
  display: grid;
  gap: 2.5rem 2rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.footer-brand {
  grid-column: 1 / -1;
}

@media (min-width: 1024px) {
  .footer-grid {
    grid-template-columns: 1.6fr 1fr 1.1fr 1.4fr 1.4fr;
  }
  .footer-brand {
    grid-column: auto;
  }
}

@media (max-width: 480px) {
  .footer-grid {
    grid-template-columns: 1fr;
  }
}

.footer-brand p {
  margin: 1rem 0 1.25rem;
  max-width: 20rem;
  font-size: 0.92rem;
  line-height: 1.6;
  color: #94a3b8;
}

.footer-resident {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.6rem;
  margin-bottom: 1.25rem;
  padding: 0.8rem 1rem;
  border-radius: 0.9rem;
  background: rgb(255 255 255 / 0.05);
  border: 1px solid rgb(255 255 255 / 0.1);
  transition: border-color 0.2s ease, background 0.2s ease;
}

.footer-resident:hover {
  background: rgb(255 255 255 / 0.08);
  border-color: rgb(255 255 255 / 0.2);
}

.footer-resident img {
  height: 26px;
  width: auto;
  flex-shrink: 0;
}

.footer-resident span {
  display: grid;
  line-height: 1.3;
}

.footer-resident b {
  color: #fff;
  font-size: 0.9rem;
}

.footer-resident small {
  color: #94a3b8;
  font-size: 0.75rem;
}

.footer-social {
  display: flex;
  gap: 0.6rem;
}

.footer-social a {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 0.8rem;
  color: #e2e8f0;
  background: rgb(255 255 255 / 0.06);
  border: 1px solid rgb(255 255 255 / 0.08);
}

.footer-social a:hover {
  color: #fff;
  background: rgb(var(--corp));
  border-color: rgb(var(--corp));
}

.site-footer h6 {
  margin-bottom: 1rem;
  font-size: 0.8rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #fff;
}

.site-footer ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 0.65rem;
  font-size: 0.92rem;
}

.site-footer ul a {
  color: #cbd5e1;
}

.site-footer ul a:hover {
  color: #fff;
}

.footer-contacts li {
  display: flex;
  gap: 0.6rem;
  align-items: baseline;
}

.footer-contacts i {
  flex-shrink: 0;
  font-size: 0.85rem;
  color: rgb(var(--corp));
  filter: brightness(1.4);
}

.footer-requisites li {
  color: #e2e8f0;
  word-break: break-word;
}

.footer-requisites span {
  color: #64748b;
  margin-right: 0.25rem;
}

.footer-bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 3rem;
  padding-top: 1.5rem;
  border-top: 1px solid rgb(255 255 255 / 0.08);
  font-size: 0.88rem;
  color: #64748b;
}

.footer-bottom a {
  color: #cbd5e1;
}

.footer-pay {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.footer-pay img {
  height: 26px;
  width: auto;
  border-radius: 4px;
}
</style>
