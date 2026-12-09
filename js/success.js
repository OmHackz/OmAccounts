import { get } from "./api.js";
import { isSafeRedirect } from "./utils.js";

const params = new URLSearchParams(location.search);
const targetParam = params.get("redirect");
const target = isSafeRedirect(targetParam) ? targetParam : "/dashboard";
const progress = document.getElementById("redirect-progress");

async function load() {
  try {
    const data = await get("/api/session");
    if (!data.loggedIn) {
      location.replace("/login");
      return;
    }
    const name = data.user.displayName || data.user.username;
    document.getElementById("success-heading").textContent =
      params.get("from") === "register"
        ? `Your OmAccount is ready, ${name}!`
        : `Welcome back, ${name}!`;
  } catch {
    location.replace("/login");
  }
}

await load();

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
window.setTimeout(() => location.replace(target), 2000);
document.getElementById("continue-now").addEventListener("click", () => location.assign(target));
