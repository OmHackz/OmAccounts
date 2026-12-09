export function initTheme() {
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const saved = (() => {
    try { return localStorage.getItem("om_theme"); } catch { return null; }
  })();

  function syncSwitch() {
    document.querySelectorAll("[data-theme-switch]").forEach((button) => {
      const dark = root.dataset.theme === "dark";
      button.setAttribute("aria-checked", String(dark));
      button.dataset.themeSwitch = "true";
      button.title = "Dark mode";
    });
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-theme-switch]");
    if (!button) return;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("om_theme", next); } catch {}
    syncSwitch();
  });

  media.addEventListener("change", (event) => {
    let chosen = null;
    try { chosen = localStorage.getItem("om_theme"); } catch {}
    if (!chosen) {
      root.dataset.theme = event.matches ? "dark" : "light";
      syncSwitch();
    }
  });
  syncSwitch();
}
