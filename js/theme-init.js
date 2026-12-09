(function () {
  var saved = null;
  try {
    saved = localStorage.getItem("om_theme");
  } catch {}
  var theme = saved === "light" || saved === "dark"
    ? saved
    : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.add("no-theme-transition");
  document.addEventListener("DOMContentLoaded", function () {
    requestAnimationFrame(function () {
      document.documentElement.classList.remove("no-theme-transition");
    });
  });
})();
