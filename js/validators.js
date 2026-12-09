// Keep in sync with api/_lib/validate.js.
export const RESERVED_USERNAMES = new Set([
  "admin", "administrator", "root", "system", "support", "help", "api", "www",
  "mail", "account", "accounts", "login", "logout", "register", "signup",
  "signin", "dashboard", "settings", "landing", "success", "profile", "about",
  "terms", "privacy", "omhackz", "omaccounts", "staff", "mod", "moderator",
  "null", "undefined", "static", "assets", "css", "js"
]);

export const AVATAR_COLORS = [
  "#6366f1", "#8b5cf6", "#22d3ee", "#14b8a6",
  "#22c55e", "#f59e0b", "#ef4444", "#ec4899"
];

export function validateUsername(username) {
  const value = String(username).trim().toLowerCase();
  if (value.length < 3 || value.length > 20) return "Username must be 3–20 characters.";
  if (!/^[a-z0-9_.]+$/.test(value)) return "Use only letters, numbers, dots, and underscores.";
  if (value.startsWith(".") || value.startsWith("_") || value.endsWith(".") || value.endsWith("_")) {
    return "Username cannot start or end with a dot or underscore.";
  }
  if (value.includes("..")) return "Username cannot contain two dots in a row.";
  if (RESERVED_USERNAMES.has(value)) return "That username is reserved.";
  return null;
}

export function validateEmail(email) {
  const value = String(email).trim().toLowerCase();
  if (value.length > 254) return "Email is too long.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email.";
  return null;
}

export function ageFromDob(dob) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const [year, month, day] = dob.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  const now = new Date();
  const today = { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1, day: now.getUTCDate() };
  let age = today.year - year;
  if (today.month < month || (today.month === month && today.day < day)) age -= 1;
  return age;
}

export function validateDob(dob) {
  const age = ageFromDob(dob);
  if (age === null) return "Enter a valid date of birth.";
  if (age < 13) return "You need to be at least 13 years old to create an OmAccount.";
  if (age > 120) return "Enter a valid date of birth.";
  return null;
}

export function validatePassword(password, identifier) {
  if (password.length < 8 || password.length > 72) return "Password must be 8–72 characters.";
  if (identifier && password.toLowerCase() === String(identifier).toLowerCase()) {
    return "Password must not equal your username or email.";
  }
  return null;
}

export function passwordStrength(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password) || password.length >= 16) score += 1;
  return Math.min(score, 4);
}
