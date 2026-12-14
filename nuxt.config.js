import { PREFIX_LOCALES, PUBLIC_PAGE_PATHS } from './utils/localeRoutes.js'

export default defineNuxtConfig({
  devtools: { enabled: false },

  hooks: {
    // Публичные страницы ещё и с префиксом языка: /kk, /en/courses, /uz/courses/english…
    // (utils/localeRoutes.js, plugins/localeRoute.js)
    'pages:extend'(pages) {
      const prefix = `/:lang(${PREFIX_LOCALES.join('|')})`
      pages
        .filter((p) => PUBLIC_PAGE_PATHS.includes(p.path))
        .forEach((p) => {
          pages.push({ ...p, name: p.name + '-lang', path: prefix + (p.path === '/' ? '' : p.path), children: [] })
        })
    },
  },
  css: [
    'primeicons/primeicons.css',
    'bootstrap-icons/font/bootstrap-icons.css',
    'plyr/dist/plyr.css',
    'vue-toastification/dist/index.css',
    '@/assets/css/main.css',
    '@/assets/css/slider-animate.css'
  ],

  app: {
    head: {
      charset: 'utf-8',
      viewport: 'width=device-width, initial-scale=1',
      meta: [
        { name: 'mailru-domain', content: 'YjGjpsYdyCkQxXzx' },
        { name: "yandex-verification", content: "1cf8ade847a957c4" }
      ],
      script: [
        {
          children: `
            (function() {
              let savedTheme = document.cookie.match(new RegExp('(^| )theme=([^;]+)'))?.[2];
              // Оформление школы с прошлого визита (utils/schoolBranding.js):
              // цвета, шрифты и закреплённая тема — до загрузки приложения, без мигания.
              // Только в кабинете и на страницах входа (isBrandedPath)
              try {
                const b = /^\\/(dashboard|auth)(\\/|$)/.test(location.pathname)
                  && JSON.parse(localStorage.getItem('school_branding') || 'null');
                if (b) {
                  for (const k in b.vars) document.documentElement.style.setProperty(k, b.vars[k]);
                  (b.fonts || []).forEach(function(href) {
                    const l = document.createElement('link');
                    l.rel = 'stylesheet'; l.href = href; l.dataset.schoolFont = href;
                    document.head.appendChild(l);
                  });
                  if (b.forced) savedTheme = b.forced;
                }
              } catch (e) {}
              if (savedTheme === 'dark') {
                document.documentElement.classList.add('dark');
              } else {
                document.documentElement.classList.remove('dark');
              }
            })();
          `,
          type: 'text/javascript',
        },
        {
          // Яндекс.Метрика и GTM. Очереди ym/dataLayer создаются сразу (init и события
          // не теряются), а сами tag.js/gtm.js грузятся позже — при первом действии
          // пользователя или через 3.5 с после load. Иначе Метрика с Вебвизором
          // занимает основной поток на 2.5–5 с при загрузке (TBT в Lighthouse)
          innerHTML: `
            (function(w, d) {
              w.ym = w.ym || function() { (w.ym.a = w.ym.a || []).push(arguments); };
              w.ym.l = 1 * new Date();
              ym(103898375, 'init', {
                ssr:true,
                webvisor:true,
                clickmap:true,
                ecommerce:"dataLayer",
                referrer: d.referrer,
                url: location.href,
                accurateTrackBounce:true,
                trackLinks:true
              });

              w.dataLayer = w.dataLayer || [];
              w.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });

              var loaded = false;
              var events = ['scroll', 'pointerdown', 'keydown', 'touchstart', 'mousemove'];
              function add(src) {
                var s = d.createElement('script');
                s.async = true;
                s.src = src;
                d.head.appendChild(s);
              }
              function load() {
                if (loaded) return;
                loaded = true;
                events.forEach(function(e) { w.removeEventListener(e, load); });
                add('https://mc.yandex.ru/metrika/tag.js?id=103898375');
                add('https://www.googletagmanager.com/gtm.js?id=GTM-KDHBKT4F');
              }
              events.forEach(function(e) { w.addEventListener(e, load, { once: true, passive: true }); });
              function later() { setTimeout(load, 3500); }
              if (d.readyState === 'complete') later();
              else w.addEventListener('load', later, { once: true });
            })(window, document);
          `,
          type: 'text/javascript',
        }
      ],
      noscript: [
        {
          innerHTML: `
            <div>
              <img
                src="https://mc.yandex.ru/watch/103898375"
                style="position:absolute; left:-9999px;"
                alt=""
              />
            </div>
          `,
        },
        {
          innerHTML: `<iframe src="https://www.googletagmanager.com/ns.html?id=GTM-KDHBKT4F" height="0" width="0" style="display:none;visibility:hidden"></iframe>`
        }
      ],
    }
  },

  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'EasySpeak',
      short_name: 'EasySpeak',
      description: 'EasySpeak Progressive Web App',
      theme_color: '#ffffff',
      background_color: '#ffffff',
      start_url: '/dashboard',
      scope: '/',
      display: 'standalone',
      lang: 'ru',
      icons: [
        {
          src: '/public/icon-192.png',
          sizes: '192x192',
          type: 'image/png'
        },
        {
          src: '/public/icon-512.png',
          sizes: '512x512',
          type: 'image/png'
        }
      ]
    },
    workbox: {
      navigateFallback: '/',
      runtimeCaching: [
        {
          urlPattern: ({ request }) => request.destination === 'document',
          handler: 'NetworkFirst',
        },
        {
          urlPattern: ({ request }) =>
            ['style', 'script', 'image', 'font'].includes(request.destination),
          handler: 'CacheFirst',
          options: {
            cacheName: 'assets-cache',
          },
        },
      ],
    },
  },

  // pdfmake — по требованию (utils/loadPdfMake.js), не модулем на каждой странице
  modules: ["@nuxtjs/i18n", 'nuxt-auth-sanctum', '@pinia/nuxt', '@vueuse/motion/nuxt'],

  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {},
    },
  },

  runtimeConfig: {
    public: {
      apiBase: process.env.NODE_ENV === 'development' ? process.env.DEV_API_URL : process.env.PROD_API_URL,
      socketBase: process.env.NODE_ENV === 'development' ? process.env.DEV_SOCKET_URL : process.env.PROD_SOCKET_URL,
      peerBase: process.env.NODE_ENV === 'development' ? process.env.DEV_PEER_URL : process.env.PROD_PEER_URL,
      // Добавляем значение по умолчанию, если .env не прочитался
      stunURL: process.env.STUN_URL || 'stun:stun.l.google.com:19302',
      turnURL: process.env.TURN_URL || 'turn.easyspeak.kz',
      turnUSERNAME: process.env.TURN_USERNAME,
      turnPASSWORD: process.env.TURN_PASSWORD,
      telegramBotName: process.env.TELEGRAM_BOT_NAME,
      tiptopPayCheckoutURL: process.env.TIPTOPPAY_CHECKOUT_URL,

      sanctum: {
        mode: 'token',
        baseUrl: process.env.NODE_ENV === 'development' ? process.env.DEV_API_URL : process.env.PROD_API_URL,
        endpoints: {
          login: '/auth/login',
          logout: '/auth/logout',
          user: '/auth/me',
        },
        redirect: {
          keepRequestedRoute: true,
          onLogin: '/dashboard',
          onLogout: '/auth/login',
          onAuthOnly: '/auth/login',
          onGuestOnly: '/dashboard',
        },
        // Добавляем хук для передачи языка
        token: {
          property: 'token',
          type: 'Bearer',
          global: true,
          required: true,
          // Добавляем хук token:before
          maxAge: 1800
        },
        hooks: {
          'token:before': (token, { $i18n }) => {
            // Получаем текущий язык из i18n
            const currentLocale = $i18n.locale;
            // Добавляем его в заголовки
            token.headers['Accept-Language'] = currentLocale;
          }
        }
      },
    },
  },

  i18n: {
    compilation: {
      strictMessage: false,
    },
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'lang',
      alwaysRedirect: true
    },
    locales: [
      {
        name: 'Қазақша',
        short_name: 'Қаз',
        code: 'kk',
        iso: 'kk-KK',
        file: 'kk-KK.js',
        flag_img: 'kk.svg'
      },
      {
        name: 'Русский',
        short_name: 'Рус',
        code: 'ru',
        iso: 'ru-RU',
        file: 'ru-RU.js',
        flag_img: 'ru.svg'
      },
      // Только интерфейс: курсы, слова и справочники из БД — на русском
      // (бэкенд: Language::forLocale)
      {
        name: 'English',
        short_name: 'Eng',
        code: 'en',
        iso: 'en-US',
        file: 'en-US.js',
      },
      {
        name: "O'zbekcha",
        short_name: "O'zb",
        code: 'uz',
        iso: 'uz-UZ',
        file: 'uz-UZ.js',
      },
      {
        name: 'Кыргызча',
        short_name: 'Кыр',
        code: 'ky',
        iso: 'ky-KG',
        file: 'ky-KG.js',
      }
    ],
    vueI18n: './i18n.config.js',
    lazy: true,
    langDir: 'lang/',
    strategy: 'no_prefix',
    defaultLocale: 'ru',
  },

  nitro: {
    // Готовые .gz/.br рядом со статикой (_nuxt/*.js, css, шрифты): Node отдаёт
    // их сжатыми сам, даже если nginx просто проксирует без gzip
    compressPublicAssets: { gzip: true, brotli: true },
  },

  features: {
    // CSS — отдельными файлами (кэшируются браузером), а не ~550 КБ <style>
    // внутри HTML каждой страницы
    inlineStyles: false,
  },

  build: {
    // vue-toastification - old commonjs module
    transpile: ['vue-toastification'],
  },

  vite: {
    vue: {
      template: {
        compilerOptions: {
          // Говорим Vue, что все теги, начинающиеся с 'add-', являются кастомными элементами
          isCustomElement: (tag) => tag.startsWith('add-')
        }
      }
    }
  },


  compatibilityDate: '2024-07-24'
})