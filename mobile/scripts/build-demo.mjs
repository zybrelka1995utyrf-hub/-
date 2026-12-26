// Веб-демо «Созвездия», которое открывается по ссылке из любой папки на сервере.
// Запуск: npm run build:demo  → папка dist-demo/
// Expo собирает с заглушкой базового пути /__SB__, а здесь она заменяется
// на путь, вычисляемый в браузере при загрузке (window.__SB).
//
// --root: сайт живёт в корне домена (Netlify и т. п.). Пути становятся
// абсолютными, а _redirects отдаёт index.html на любой адрес, чтобы
// обновление страницы на внутреннем экране не ломало приложение.
//
// --base=/путь: сайт живёт в подпапке домена (GitHub Pages: /имя-репозитория).
// Пути абсолютные с этим префиксом, 404.html повторяет index.html — так GitHub
// Pages открывает приложение при обновлении внутреннего экрана.
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, readdirSync, rmSync, statSync, renameSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const baseArg = args.find((a) => a.startsWith("--base="));
const root = args.includes("--root") || !!baseArg;
// Префикс абсолютных путей: "" для корня домена, "/-" для подпапки, null — вычисляется в браузере
const prefix = baseArg ? "/" + baseArg.slice(7).replace(/^\/+|\/+$/g, "") : root ? "" : null;
if (prefix === "/") throw new Error("--base: укажите подпапку, например --base=/-");
const out = args.find((a) => !a.startsWith("--")) ?? "dist-demo";
rmSync(out, { recursive: true, force: true });
execSync(`npx expo export --platform web --output-dir ${out}`, {
  stdio: "inherit",
  env: { ...process.env, DEMO_WEB: "1", EXPO_OFFLINE: "1" },
});

const walk = (d) =>
  readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

// Имена, начинающиеся с «_», хостинг артефактов резервирует: _expo → bundle
renameSync(join(out, "_expo"), join(out, "bundle"));
rmSync(join(out, "metadata.json"), { force: true });

let replaced = 0;
for (const file of walk(join(out, "bundle"))) {
  if (!file.endsWith(".js")) continue;
  const src = readFileSync(file, "utf8");
  // "/__SB__…" → (window.__SB||"")+"…"; экранированные строки внутри JSON манифеста не трогаем
  const next = src.replace(/(?<!\\)"\/__SB__/g, () => (replaced++, '(window.__SB||"")+"'));
  if (next.includes("/_expo/static")) throw new Error(`${file}: остался путь /_expo/static`);
  writeFileSync(file, next);
}

const indexPath = join(out, "index.html");
let html = readFileSync(indexPath, "utf8")
  .replaceAll('"/__SB__/_expo/', root ? `"${prefix}/bundle/` : '"bundle/')
  .replaceAll('"/__SB__/', root ? `"${prefix}/` : '"')
  .replace('<html lang="en">', '<html lang="ru">')
  .replace(
    "<title>Созвездие</title>",
    `<title>Созвездие</title>
    <meta name="claude:search" content="Демо мобильного приложения «Созвездие»: натальная карта, нумерология, Бацзы, Human Design, совместимость пар и фэн-шуй дома в одном разборе. Тёмно-синий интерфейс с золотом, как на телефоне. Похоже на астрологическое приложение или гороскоп." />
    <meta name="theme-color" content="#0A0918" />
    <link rel="manifest" href="${root ? `${prefix}/` : ""}manifest.webmanifest" />
    <link rel="apple-touch-icon" href="${root ? `${prefix}/` : ""}apple-touch-icon.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="Созвездие" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <script>${root ? `window.__SB = ${JSON.stringify(prefix)};` : 'window.__SB = location.pathname.replace(/\\/(index\\.html)?$/, "");'}</script>`,
  );
if (html.includes("__SB__")) throw new Error("index.html: заглушка базового пути осталась");
writeFileSync(indexPath, html);
if (root && !baseArg) writeFileSync(join(out, "_redirects"), "/*  /index.html  200\n");
if (baseArg) {
  writeFileSync(join(out, "404.html"), html);
  writeFileSync(join(out, ".nojekyll"), "");
}
// Манифест: сайт можно установить на главный экран как приложение
const base = root ? `${prefix}/` : "./";
writeFileSync(
  join(out, "manifest.webmanifest"),
  JSON.stringify(
    {
      name: "Созвездие",
      short_name: "Созвездие",
      description: "Астрология, нумерология и другие системы самопознания в одном разборе",
      lang: "ru",
      start_url: base,
      scope: base,
      display: "standalone",
      orientation: "portrait",
      background_color: "#0A0918",
      theme_color: "#0A0918",
      icons: [
        { src: `${base}icon-192.png`, sizes: "192x192", type: "image/png" },
        { src: `${base}icon-512.png`, sizes: "512x512", type: "image/png" },
        { src: `${base}icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    null,
    2,
  ),
);
console.log(`демо готово: ${out} (замен в бандле: ${replaced})`);
