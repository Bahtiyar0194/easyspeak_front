// Картинки превью ссылок (og:image) 1200×630 — по одной на язык сайта:
// public/images/og/og-<язык>.jpg. Подключены в plugins/seo.js.
//
// Тексты берутся из переводов главной (lang/*.js: pages.home.hero.*,
// features.*, ai_lessons.kicker), фото — из public/images/conference/people.
// Поменяли тексты главной или дизайн ниже — перегенерируйте:
//
//   node scripts/og-image/generate.mjs
//
// и увеличьте ?v= у og:image в plugins/seo.js (соцсети кэшируют по адресу).
// Нужен Google Chrome; путь — CHROME_PATH, иначе стандартный для ОС.
// Только Chrome, без зависимостей: снимок страницы в PNG, затем Chrome же
// перекодирует его в JPEG через canvas.

import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT_DIR = path.join(ROOT, 'public/images/og');
const JPEG_QUALITY = 0.86;
const LOCALES = { ru: 'ru-RU', kk: 'kk-KK', en: 'en-US', uz: 'uz-UZ', ky: 'ky-KG' };

const CHROME = process.env.CHROME_PATH || {
  win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
}[process.platform] || 'google-chrome';

const fileUrl = (rel) => pathToFileURL(path.join(ROOT, rel)).href;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const chrome = (args) =>
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore'],
  });

const logo = fs.readFileSync(path.join(ROOT, 'public/images/logo-dark.svg'), 'utf8').replace(/<\?xml[^>]*>/, '');

const page = (h) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:R;src:url('${fileUrl('assets/fonts/roboto/Roboto-Regular.woff2')}')format('woff2');font-weight:400}
@font-face{font-family:R;src:url('${fileUrl('assets/fonts/roboto/Roboto-Medium.woff2')}')format('woff2');font-weight:500}
@font-face{font-family:R;src:url('${fileUrl('assets/fonts/roboto/Roboto-Bold.woff2')}')format('woff2');font-weight:700}
@font-face{font-family:R;src:url('${fileUrl('assets/fonts/roboto/Roboto-Black.woff2')}')format('woff2');font-weight:900}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1200px;height:630px;overflow:hidden}
body{font-family:R,sans-serif;color:#fff;position:relative;
  background:radial-gradient(700px 500px at 85% 20%,rgba(59,130,246,.35),transparent 70%),
             radial-gradient(600px 420px at 10% 110%,rgba(139,92,246,.30),transparent 70%),#0b1120}
.grid{position:absolute;inset:0;background-image:linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px);background-size:40px 40px;
  -webkit-mask-image:radial-gradient(900px 600px at 30% 40%,#000,transparent 80%)}
.left{position:absolute;left:64px;top:0;bottom:0;width:620px;display:flex;flex-direction:column;justify-content:center}
.logo svg{height:62px;width:auto;display:block}
.badge{align-self:flex-start;margin-top:40px;padding:8px 16px;border-radius:18px;font-size:19px;line-height:1.3;font-weight:500;color:#bfdbfe;
  background:rgba(59,130,246,.16);border:1px solid rgba(96,165,250,.35)}
h1{margin-top:22px;font-size:54px;line-height:1.06;font-weight:900;letter-spacing:-.5px}
.accent{display:block;background:linear-gradient(90deg,#3b82f6,#8b5cf6 60%,#22c55e);-webkit-background-clip:text;background-clip:text;color:transparent;padding-bottom:6px}
.pills{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px;max-width:580px}
.pill{display:flex;align-items:center;gap:10px;padding:9px 16px;border-radius:14px;font-size:19px;font-weight:500;color:#e2e8f0;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)}
.dot{width:10px;height:10px;border-radius:50%}
.card{position:absolute;left:712px;top:96px;width:440px;padding:16px;border-radius:24px;background:rgba(15,23,42,.85);border:1px solid rgba(255,255,255,.12);
  box-shadow:0 40px 80px -30px rgba(0,0,0,.8),0 0 0 1px rgba(59,130,246,.15);transform:rotate(-2.5deg)}
.bar{display:flex;align-items:center;justify-content:space-between;font-size:17px;color:#cbd5e1;margin:2px 4px 14px}
.live{display:flex;align-items:center;gap:8px;color:#4ade80;font-weight:500}
.live i{width:10px;height:10px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 5px rgba(34,197,94,.2)}
.main{position:relative;height:236px;border-radius:16px;background:url('${fileUrl('public/images/conference/people/mentor.webp')}') center 22%/cover}
.tag{position:absolute;left:12px;bottom:12px;padding:5px 12px;border-radius:10px;font-size:16px;background:rgba(2,6,23,.7)}
.row{display:flex;gap:12px;margin-top:12px}
.small{flex:1;height:100px;border-radius:14px;background-size:cover;background-position:center 25%}
.done{position:absolute;left:676px;top:452px;display:flex;align-items:center;gap:12px;padding:14px 20px;border-radius:16px;background:#fff;color:#0f172a;
  font-size:19px;font-weight:700;box-shadow:0 20px 40px -16px rgba(0,0,0,.7);transform:rotate(-2.5deg)}
.check{width:30px;height:30px;border-radius:50%;background:#22c55e;color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px}
.done small{display:block;font-size:15px;font-weight:400;color:#64748b;margin-top:2px}
</style></head><body>
<div class="grid"></div>
<div class="left">
  <div class="logo">${logo}</div>
  <div class="badge">${esc(h.hero.badge)}</div>
  <h1>${esc(h.hero.title_1)}<span class="accent">${esc(h.hero.title_2)}</span></h1>
  <div class="pills">
    <span class="pill"><span class="dot" style="background:#3b82f6"></span>${esc(h.features.conference.title)}</span>
    <span class="pill"><span class="dot" style="background:#8b5cf6"></span>${esc(h.ai_lessons.kicker)}</span>
    <span class="pill"><span class="dot" style="background:#22c55e"></span>${esc(h.features.tasks.title)}</span>
  </div>
</div>
<div class="card">
  <div class="bar"><span>${esc(h.hero.mock.lesson)}</span><span class="live"><i></i>${esc(h.hero.mock.live)}</span></div>
  <div class="main"><span class="tag">${esc(h.hero.mock.teacher)}</span></div>
  <div class="row">
    <div class="small" style="background-image:url('${fileUrl('public/images/conference/people/girl.webp')}')"></div>
    <div class="small" style="background-image:url('${fileUrl('public/images/conference/people/boy.webp')}')"></div>
  </div>
</div>
<div class="done"><span class="check">✓</span><span>${esc(h.hero.mock.task_done)}<small>${esc(h.hero.mock.task_name)}</small></span></div>
</body></html>`;

// PNG → JPEG в самом Chrome: картинка data:-адресом (холст не «заражается»),
// результат — data:-адрес в тексте страницы (--dump-dom)
const toJpeg = (pngPath, tmp) => {
  const png = fs.readFileSync(pngPath).toString('base64');
  const html = path.join(tmp, 'encode.html');
  fs.writeFileSync(html, `<!DOCTYPE html><body><script>
const img = new Image();
img.onload = () => {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  c.getContext('2d').drawImage(img, 0, 0);
  document.body.textContent = 'JPEG:' + c.toDataURL('image/jpeg', ${JPEG_QUALITY}) + ':END';
};
img.src = 'data:image/png;base64,${png}';
</script></body>`);
  const dom = chrome(['--virtual-time-budget=5000', '--dump-dom', pathToFileURL(html).href]);
  const match = dom.match(/JPEG:data:image\/jpeg;base64,([A-Za-z0-9+/=]+):END/);
  if (!match) throw new Error('JPEG encoding failed');
  return Buffer.from(match[1], 'base64');
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'og-image-'));
fs.mkdirSync(OUT_DIR, { recursive: true });
try {
  for (const [code, file] of Object.entries(LOCALES)) {
    const { default: lang } = await import(fileUrl('lang/' + file + '.js'));
    const html = path.join(tmp, `og-${code}.html`);
    const png = path.join(tmp, `og-${code}.png`);
    fs.writeFileSync(html, page(lang.pages.home));
    chrome(['--force-device-scale-factor=1', '--window-size=1200,630', '--virtual-time-budget=3000',
      '--screenshot=' + png, pathToFileURL(html).href]);
    const out = path.join(OUT_DIR, `og-${code}.jpg`);
    fs.writeFileSync(out, toJpeg(png, tmp));
    console.log(path.relative(ROOT, out), Math.round(fs.statSync(out).size / 1024) + ' KB');
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
