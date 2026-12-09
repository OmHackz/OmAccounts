export function isSafeRedirect(url, allowLocalhost = false) {
  if (typeof url !== "string" || !url) return false;
  if (/[\u0000-\u001F\u007F\\]/.test(url)) return false;

  if (url.startsWith("/") && !url.startsWith("//")) {
    return true;
  }

  try {
    const parsed = new URL(url);
    if (parsed.username || parsed.password) return false;
    if (parsed.protocol === "https:") {
      return parsed.hostname === "omhackz.top" ||
        parsed.hostname.endsWith(".omhackz.top");
    }
    if (allowLocalhost && parsed.protocol === "http:") {
      return parsed.hostname === "localhost";
    }
  } catch {
    return false;
  }
  return false;
}
