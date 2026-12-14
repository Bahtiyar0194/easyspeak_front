<template>
  <!-- Страница /error: логотип и ошибка по центру, без меню -->
  <div class="error-layout">
    <header class="error-layout-header px-4 lg:px-12">
      <nuxt-link :to="homePath" class="inline-block">
        <img class="w-28 logo-light" src="~/public/images/logo-light.svg" alt="EasySpeak" />
        <img class="w-28 logo-dark" src="~/public/images/logo-dark.svg" alt="EasySpeak" />
      </nuxt-link>
    </header>
    <main class="error-layout-main">
      <NuxtPage />
    </main>
  </div>
</template>

<script setup>
const authUser = useSanctumUser();
const publicPath = usePublicPath();
const homePath = computed(() => (authUser.value ? "/dashboard" : publicPath("/")));
</script>

<style scoped>
.error-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  overflow: hidden;
}

.error-layout-header {
  display: flex;
  align-items: center;
  height: 72px;
  flex-shrink: 0;
}

.error-layout-main {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  padding-bottom: 72px;
}
</style>
