export function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;"
  }[char]));
}

export function initials(name) {
  const parts = String(name || "Om").trim().split(/\s+/).filter(Boolean);
  return (parts.slice(0, 2).map((part) => part[0]).join("") || "O").toUpperCase();
}

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric"
  }).format(date);
}

export function getRedirectParam() {
  return new URLSearchParams(location.search).get("redirect") || "/dashboard";
}

export function isSafeRedirect(url) {
  if (typeof url !== "string" || !url) return false;
  if (/[\u0000-\u001F\u007F\\]/.test(url)) return false;
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  try {
    const parsed = new URL(url);
    if (parsed.username || parsed.password) return false;
    if (parsed.protocol === "https:") {
      return parsed.hostname === "omhackz.top" || parsed.hostname.endsWith(".omhackz.top");
    }
    if (parsed.protocol === "http:" && parsed.hostname === "localhost") {
      return /^http:\/\/localhost:3000(?:\/|$)/.test(url);
    }
  } catch {
    return false;
  }
  return false;
}
