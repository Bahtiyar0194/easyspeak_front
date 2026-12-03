// Пошаговые инструкции со страницы «Помощь»: подсветка элементов и подсказки
// (как driver.js, но свой компонент — components/ui/onboardingTour.vue).
// Пройденные инструкции хранятся на сервере (onboarding/get, onboarding/mark).
//
// Инструкция:
//   route — страница, с которой она начинается;
//   scope — пока адрес содержит scope, инструкция идёт; ушли — закрывается;
//   steps — шаги. Шаг:
//     key    — тексты guide.<инструкция>.<key>.title / .text;
//     target — подсветить элемент [data-tour="…"] (без него — окно по центру);
//     click  — дальше по нажатию на сам элемент (кнопки «Далее» нет);
//     wait   — элемент появится после действия пользователя (сохранение,
//              переход на другую страницу): ждём сколько нужно, а пока —
//              только маленькая плашка, страница доступна целиком

export const ONBOARDING_TOURS = {
  create_course: {
    route: "/dashboard/courses",
    scope: "/dashboard/courses",
    steps: [
      { key: "start", target: "create-course", click: true },
      { key: "name", target: "course-form-name", wait: true },
      { key: "lang", target: "course-form-lang" },
      { key: "poster", target: "course-form-poster" },
      { key: "save", target: "course-form-submit", click: true },
      { key: "publish", target: "publish-course", wait: true },
      { key: "level", target: "add-level" },
    ],
  },
  invite_user: {
    route: "/dashboard/users-groups?tab=users",
    scope: "/dashboard/users-groups",
    steps: [
      { key: "start", target: "invite-user", click: true },
      { key: "contacts", target: "invite-form-contacts", wait: true },
      { key: "roles", target: "invite-form-roles" },
      { key: "save", target: "invite-form-submit", click: true },
    ],
  },
  // Мастер из 4 шагов: каждый «Продолжить» проверяется сервером — следующий
  // шаг инструкции ждёт, пока откроется следующий шаг мастера
  create_group: {
    route: "/dashboard/users-groups?tab=groups",
    scope: "/dashboard/users-groups",
    steps: [
      { key: "start", target: "create-group", click: true },
      { key: "details", target: "group-form-step-1", wait: true },
      { key: "next", target: "group-form-submit", click: true },
      { key: "schedule", target: "group-form-step-2", wait: true },
      { key: "next", target: "group-form-submit", click: true },
      { key: "members", target: "group-form-step-3", wait: true },
      { key: "next", target: "group-form-submit", click: true },
      { key: "summary", target: "group-form-step-4", wait: true },
      { key: "save", target: "group-form-submit", click: true },
    ],
  },
};

// Разделы страницы «Помощь» и инструкции в них (roles — кому показывать)
export const HELP_SECTIONS = [
  {
    key: "courses",
    icon: "pi pi-book",
    guides: [
      { tour: "create_course", icon: "pi pi-plus-circle", roles: [1, 2, 7] },
    ],
  },
  {
    key: "users_groups",
    icon: "pi pi-users",
    guides: [
      { tour: "invite_user", icon: "pi pi-user-plus", roles: [1, 2, 3] },
      { tour: "create_group", icon: "pi pi-users", roles: [1, 2, 3] },
    ],
  },
];

export const useOnboarding = () => {
  const { $axiosPlugin } = useNuxtApp();
  const router = useRouter();
  const localePath = useLocalePath();

  const doneTours = useState("onboarding-done", () => []);
  // Идущая инструкция: { name, step } или null
  const activeTour = useState("onboarding-tour", () => null);

  const load = async () => {
    try {
      const response = await $axiosPlugin.get("onboarding/get");
      doneTours.value = response.data.done_tours || [];
    } catch (e) {
      // не страшно: просто не отметим пройденные
    }
  };

  const mark = async (tour) => {
    try {
      const response = await $axiosPlugin.post("onboarding/mark", { tour });
      doneTours.value = response.data.done_tours || [];
    } catch (e) {
      // ignore
    }
  };

  // Перейти на страницу инструкции и запустить её
  const startTour = async (name) => {
    const tour = ONBOARDING_TOURS[name];
    if (!tour) return;
    activeTour.value = null;
    await router.push(localePath(tour.route));
    activeTour.value = { name, step: 0 };
  };

  const finishTour = async (completed) => {
    const name = activeTour.value?.name;
    activeTour.value = null;
    if (completed && name) await mark(name);
  };

  return { doneTours, activeTour, load, startTour, finishTour };
};
