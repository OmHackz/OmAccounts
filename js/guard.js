import { get } from "./api.js";
import { post } from "./api.js";
import { isSafeRedirect } from "./utils.js";

export async function requireAuth() {
  document.documentElement.classList.add("auth-pending");
  try {
    const data = await get("/api/session");
    if (!data.loggedIn) {
      await post("/api/logout", {}).catch(() => {});
      const redirect = isSafeRedirect(location.pathname + location.search)
        ? location.pathname + location.search
        : "/dashboard";
      location.replace(`/login?redirect=${encodeURIComponent(redirect)}`);
      return null;
    }
    document.documentElement.classList.remove("auth-pending");
    return data.user;
  } catch {
    document.documentElement.classList.remove("auth-pending");
    location.replace("/login");
    return null;
  }
}

export async function redirectIfAuthed() {
  document.documentElement.classList.add("auth-pending");
  try {
    const data = await get("/api/session");
    if (data.loggedIn) {
      const target = new URLSearchParams(location.search).get("redirect");
      location.replace(isSafeRedirect(target) ? target : "/dashboard");
      return data.user;
    }
  } catch {}
  document.documentElement.classList.remove("auth-pending");
  return null;
}
