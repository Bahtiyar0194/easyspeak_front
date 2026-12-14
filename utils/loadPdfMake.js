// pdfmake (~1 МБ со шрифтами) — только когда нужен PDF, а не на каждой странице.
// Те же файлы с CDN, что раньше подключал модуль nuxt-pdfmake
const CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.12/";

let loading = null;

const addScript = (src) =>
  new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = false; // vfs_fonts — строго после pdfmake
    s.onload = resolve;
    s.onerror = () => reject(new Error("Failed to load " + src));
    document.head.appendChild(s);
  });

export const loadPdfMake = () => {
  if (window.pdfMake?.vfs) return Promise.resolve(window.pdfMake);
  if (!loading) {
    loading = Promise.all([addScript(CDN + "pdfmake.min.js"), addScript(CDN + "vfs_fonts.min.js")])
      .then(() => window.pdfMake)
      .catch((e) => {
        loading = null;
        throw e;
      });
  }
  return loading;
};
