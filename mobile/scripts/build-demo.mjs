// Веб-демо «Созвездия», которое открывается по ссылке из любой папки на сервере.
// Запуск: npm run build:demo  → папка dist-demo/
// Expo собирает с заглушкой базового пути /__SB__, а здесь она заменяется
// на путь, вычисляемый в браузере при загрузке (window.__SB).
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, readdirSync, rmSync, statSync, renameSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] ?? "dist-demo";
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
  .replaceAll('"/__SB__/_expo/', '"bundle/')
  .replaceAll('"/__SB__/', '"')
  .replace('<html lang="en">', '<html lang="ru">')
  .replace(
    "<title>Созвездие</title>",
    `<title>Созвездие</title>
    <meta name="claude:search" content="Демо мобильного приложения «Созвездие»: натальная карта, нумерология, Бацзы, Human Design, совместимость пар и фэн-шуй дома в одном разборе. Тёмно-синий интерфейс с золотом, как на телефоне. Похоже на астрологическое приложение или гороскоп." />
    <meta name="theme-color" content="#0A0E27" />
    <script>window.__SB = location.pathname.replace(/\\/(index\\.html)?$/, "");</script>`,
  );
if (html.includes("__SB__")) throw new Error("index.html: заглушка базового пути осталась");
writeFileSync(indexPath, html);
console.log(`демо готово: ${out} (замен в бандле: ${replaced})`);
