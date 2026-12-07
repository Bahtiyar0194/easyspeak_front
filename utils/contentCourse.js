// Курс по умолчанию в окнах «Добавить слово / фразу». Один ключ на словарь
// и фразы: добавляют обычно подряд в один и тот же курс
const STORAGE_KEY = "es:content_course_id";

const readLast = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
};

export const rememberContentCourse = (courseId) => {
  if (!courseId) return;
  try {
    localStorage.setItem(STORAGE_KEY, String(courseId));
  } catch {
    // Хранилище недоступно (приватный режим) — просто не запоминаем
  }
};

// Порядок: единственный доступный курс → один курс в фильтре списка →
// курс, выбранный в прошлый раз. Иначе пусто — пользователь выберет сам
export const defaultContentCourse = (editableCourses, filterForm) => {
  const ids = (editableCourses || []).map((c) => String(c.course_id));
  if (ids.length === 1) return ids[0];

  if (filterForm) {
    const filtered = new FormData(filterForm).getAll("courses[]").map(String);
    if (filtered.length === 1 && ids.includes(filtered[0])) return filtered[0];
  }

  const last = readLast();
  return ids.includes(last) ? last : "";
};
