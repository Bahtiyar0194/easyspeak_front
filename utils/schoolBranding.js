// Оформление школы: цвет, шрифты и тема.
// Цвет задаётся CSS-переменными (--brand*), из них main.css собирает --corp,
// а Tailwind — классы bg-corp, text-corp, bg-corp/10 и т.д.

// Ключ — color_class из таблицы colors. Значения — "R G B".
// brand — для светлой темы: на нём белый текст кнопок читается (контраст ≥ 3.3),
// поэтому у светлых цветов взят оттенок 600. dark — для тёмной темы (оттенок 500).
// soft — светлый оттенок (200), light — 400, second — второй цвет градиентов.
export const PALETTE = {
  accent: { brand: "59 130 246", dark: "59 130 246", soft: "191 219 254", light: "96 165 250", second: "139 92 246", swatch: "#3b82f6" },
  indigo: { brand: "99 102 241", dark: "99 102 241", soft: "199 210 254", light: "129 140 248", second: "67 56 202", swatch: "#6366f1" },
  violet: { brand: "139 92 246", dark: "139 92 246", soft: "221 214 254", light: "167 139 250", second: "109 40 217", swatch: "#8b5cf6" },
  purple: { brand: "168 85 247", dark: "168 85 247", soft: "233 213 255", light: "192 132 252", second: "126 34 206", swatch: "#a855f7" },
  fuchsia: { brand: "217 70 239", dark: "217 70 239", soft: "245 208 254", light: "232 121 249", second: "162 28 175", swatch: "#d946ef" },
  pink: { brand: "236 72 153", dark: "236 72 153", soft: "251 207 232", light: "244 114 182", second: "190 24 93", swatch: "#ec4899" },
  rose: { brand: "244 63 94", dark: "244 63 94", soft: "254 205 211", light: "251 113 133", second: "190 18 60", swatch: "#f43f5e" },
  sky: { brand: "2 132 199", dark: "14 165 233", soft: "186 230 253", light: "56 189 248", second: "7 89 133", swatch: "#0284c7" },
  cyan: { brand: "8 145 178", dark: "6 182 212", soft: "165 243 252", light: "34 211 238", second: "21 94 117", swatch: "#0891b2" },
  teal: { brand: "13 148 136", dark: "20 184 166", soft: "153 246 228", light: "45 212 191", second: "17 94 89", swatch: "#0d9488" },
  emerald: { brand: "5 150 105", dark: "16 185 129", soft: "167 243 208", light: "52 211 153", second: "6 95 70", swatch: "#059669" },
  green: { brand: "22 163 74", dark: "34 197 94", soft: "187 247 208", light: "74 222 128", second: "22 101 52", swatch: "#16a34a" },
  orange: { brand: "234 88 12", dark: "249 115 22", soft: "254 215 170", light: "251 146 60", second: "154 52 18", swatch: "#ea580c" },
};

// Ключ — font_class из таблицы fonts. Roboto лежит в проекте,
// остальные грузятся с Google Fonts (все с казахскими буквами)
export const FONTS = {
  roboto: { family: "Roboto" },
  montserrat: { family: "Montserrat", google: "Montserrat:wght@400;500;600;700" },
  opensans: { family: "Open Sans", google: "Open+Sans:wght@400;500;600;700" },
  inter: { family: "Inter", google: "Inter:wght@400;500;600;700" },
  nunito: { family: "Nunito", google: "Nunito:wght@400;500;600;700" },
  rubik: { family: "Rubik", google: "Rubik:wght@400;500;600;700" },
  ptsans: { family: "PT Sans", google: "PT+Sans:wght@400;700" },
  comfortaa: { family: "Comfortaa", google: "Comfortaa:wght@400;500;600;700" },
};

// theme_id: 1 — обе темы на выбор пользователя, 2 — только светлая, 3 — только тёмная
export const forcedThemeOf = (themeId) =>
  Number(themeId) === 2 ? "light" : Number(themeId) === 3 ? "dark" : null;

const STORAGE_KEY = "school_branding";

// Оформление школы действует только в кабинете и на страницах входа.
// Главная и прочие страницы EasySpeak остаются в стандартном виде.
// Тот же шаблон — в скрипте nuxt.config.js
export const isBrandedPath = (path) => /^\/(dashboard|auth)(\/|$)/.test(path || "");

// "montserrat_title" → "montserrat"
const fontKey = (cls) => String(cls || "").replace(/_(title|body)$/, "");

const fontStack = (key) => `'${(FONTS[key] || FONTS.roboto).family}', sans-serif`;

export const fontHref = (key) =>
  FONTS[key]?.google
    ? `https://fonts.googleapis.com/css2?family=${FONTS[key].google}&display=swap`
    : null;

export const loadFont = (href) => {
  if (!href || document.querySelector(`link[data-school-font="${href}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.schoolFont = href;
  document.head.appendChild(link);
};

const savedTheme = () =>
  document.cookie.match(/(^| )theme=([^;]+)/)?.[2] === "dark" ? "dark" : "light";

// Сохранённая пользователем тема или закреплённая школой
export const applyTheme = (forced) => {
  document.documentElement.classList.toggle("dark", (forced || savedTheme()) === "dark");
};

// branding: { color_scheme_class, title_font_class, body_font_class, theme_id }.
// Без аргумента — оформление по умолчанию. persist: false — предпросмотр,
// в localStorage не сохраняем. show: false — запомнить, но не применять
// (страница вне кабинета)
export const applyBranding = (branding = null, { persist = true, show = true } = {}) => {
  const root = document.documentElement;
  const p = PALETTE[branding?.color_scheme_class] || PALETTE.accent;
  const title = fontKey(branding?.title_font_class);
  const body = fontKey(branding?.body_font_class);

  const vars = {
    "--brand": p.brand,
    "--brand-dark": p.dark,
    "--brand-soft": p.soft,
    "--brand-light": p.light,
    "--brand-second": p.second,
    "--font-title": fontStack(title),
    "--font-body": fontStack(body),
  };
  const fonts = [fontHref(title), fontHref(body)].filter(Boolean);
  const forced = forcedThemeOf(branding?.theme_id);

  if (show) {
    for (const [name, value] of Object.entries(vars)) {
      root.style.setProperty(name, value);
    }
    fonts.forEach(loadFont);
    applyTheme(forced);
  } else {
    for (const name of Object.keys(vars)) root.style.removeProperty(name);
    applyTheme(null);
  }

  // Запоминаем, чтобы при следующей загрузке применить до ответа сервера
  // (скрипт в nuxt.config.js) — без мигания стандартного синего
  if (!persist) return;
  try {
    if (branding) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ vars, fonts, forced }));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch (e) {}
};
