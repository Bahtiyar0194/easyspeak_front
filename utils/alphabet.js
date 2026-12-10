const letters = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"];

const latin = "abcdefghijklmnopqrstuvwxyz";

// Строчные алфавиты языков курса, в которых задания на буквы доступны
// (alphabetic в config/course_languages.php на бэкенде)
const alphabets = {
  en: latin,
  ru: "абвгдеёжзийклмнопрстуфхцчшщъыьэюя",
  kk: "аәбвгғдеёжзийкқлмнңоөпрстуұүфхһцчшщъыіьэюя",
  tr: "abcçdefgğhıijklmnoöprsştuüvyz",
  de: latin + "äöüß",
  fr: latin + "àâçéèêëîïôùûü",
  es: latin + "ñáéíóú",
  it: latin + "àèéìòù",
};

/** Буквы алфавита языка курса или null, если алфавит не задан */
const alphabetFor = (lang) => {
  const alphabet = alphabets[String(lang || "").toLowerCase()];
  return alphabet ? Array.from(alphabet) : null;
};

export { letters, alphabets, alphabetFor };
