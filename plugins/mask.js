import VueTheMask from 'vue-the-mask';

export default defineNuxtPlugin((nuxtApp) => {
    // Библиотека — CommonJS: в продакшен-сборке Node отдаёт весь exports, а сам
    // плагин лежит в .default. Без этого v-mask на сервере не регистрируется,
    // и страница с маской при прямом открытии падает с ошибкой 500
    nuxtApp.vueApp.use(typeof VueTheMask === 'function' ? VueTheMask : VueTheMask.default);
  });