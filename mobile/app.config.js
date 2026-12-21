// Обычная сборка берёт настройки из app.json как есть.
// DEMO_WEB=1 — веб-демо для открытия по ссылке: один бандл и подменяемый базовый путь
// (настоящий путь подставляет scripts/build-demo.mjs при загрузке страницы).
module.exports = ({ config }) => {
  if (!process.env.DEMO_WEB) return config;
  return {
    ...config,
    experiments: { ...config.experiments, baseUrl: "/__SB__" },
    plugins: config.plugins.map((p) =>
      p === "expo-router" || (Array.isArray(p) && p[0] === "expo-router")
        ? ["expo-router", { ...(Array.isArray(p) ? p[1] : {}), asyncRoutes: false }]
        : p,
    ),
  };
};
