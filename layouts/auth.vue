<template>
  <!-- Вход, регистрация, восстановление пароля, приглашение.
       Слева — форма с логотипом и ссылкой на главную, справа (от lg) —
       панель: EasySpeak на главном домене, школа — на её поддомене.
       Длинная форма (регистрация) прокручивает страницу целиком -->
  <div class="auth-shell">
    <div class="auth-main">
      <header class="auth-top">
        <nuxt-link :to="localePath('/')" class="auth-home" :aria-label="$t('auth_layout.back_home')">
          <schoolLogo />
        </nuxt-link>
        <nuxt-link :to="localePath('/')" class="auth-back">
          <i class="pi pi-arrow-left" aria-hidden="true"></i>
          <span>{{ $t("auth_layout.back_home") }}</span>
        </nuxt-link>
      </header>

      <main class="auth-content">
        <NuxtPage />
      </main>
    </div>

    <aside class="auth-aside" aria-hidden="true">
      <authAside />
    </aside>
  </div>
</template>

<script setup>
import schoolLogo from "../components/ui/schoolLogo.vue";
import authAside from "../components/auth/authAside.vue";

const localePath = useLocalePath();
</script>
