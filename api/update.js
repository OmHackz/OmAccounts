import bcrypt from "bcryptjs";
import { mutate, findUserById, toSelfUser } from "./_lib/db.js";
import { getUserFromRequest, signSession, setSessionCookie, clearSessionCookie } from "./_lib/auth.js";
import { AVATAR_COLORS } from "./_lib/validate.js";
import { applyCors, handlePreflight } from "./_lib/cors.js";
import { guardMethod, readJson, ok, fail } from "./_lib/http.js";

function isSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const allowed = process.env.ALLOW_LOCALHOST === "true"
    ? [process.env.ACCOUNT_ORIGIN || "https://account.omhackz.top", "http://localhost:3000"]
    : [process.env.ACCOUNT_ORIGIN || "https://account.omhackz.top"];
  return allowed.includes(origin);
}

export default async function handler(req, res) {
  applyCors(req, res);
  if (handlePreflight(req, res)) return;
  if (!guardMethod(req, res, ["POST"])) return;
  if (req.headers["content-type"]?.split(";")[0].trim() !== "application/json") {
    return fail(res, 400, "INVALID_JSON", "Content-Type must be application/json.");
  }
  if (req.headers["x-requested-with"] !== "omaccounts") {
    return fail(res, 403, "FORBIDDEN", "Missing OmAccounts request header.");
  }
  if (!isSameOrigin(req)) return fail(res, 403, "FORBIDDEN_ORIGIN", "Origin is not allowed.");

  try {
    const body = await readJson(req, res);
    if (!body) return;
    const current = await getUserFromRequest(req);
    if (!current) return fail(res, 401, "UNAUTHENTICATED", "Please sign in again.");

    if (body.action === "profile") {
      const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
      const bio = typeof body.bio === "string" ? body.bio.trim() : "";
      if (displayName.length < 1 || displayName.length > 30) {
        return fail(res, 400, "VALIDATION_ERROR", "Display name must be 1–30 characters.", "displayName");
      }
      if (bio.length > 160) {
        return fail(res, 400, "VALIDATION_ERROR", "Bio must be 0–160 characters.", "bio");
      }
      if (!AVATAR_COLORS.includes(body.avatarColor)) {
        return fail(res, 400, "VALIDATION_ERROR", "Choose a valid avatar color.", "avatarColor");
      }
      let updated = null;
      await mutate((db) => {
        const user = findUserById(db, current.id);
        if (!user) return null;
        user.displayName = displayName;
        user.bio = bio;
        user.avatarColor = body.avatarColor;
        updated = user;
        return db;
      });
      if (!updated) return fail(res, 401, "UNAUTHENTICATED", "Please sign in again.");
      return ok(res, 200, { user: toSelfUser(updated) });
    }

    if (body.action === "password") {
      const currentPassword = String(body.currentPassword || "");
      const newPassword = String(body.newPassword || "");
      if (!await bcrypt.compare(currentPassword, current.passwordHash)) {
        return fail(res, 401, "INVALID_CREDENTIALS", "The current password is incorrect.", "currentPassword");
      }
      if (newPassword.length < 8 || newPassword.length > 72) {
        return fail(res, 400, "VALIDATION_ERROR", "Password must be 8–72 characters.", "newPassword");
      }
      if (newPassword.toLowerCase() === current.username || newPassword.toLowerCase() === current.email) {
        return fail(res, 400, "VALIDATION_ERROR", "Password must not equal your username or email.", "newPassword");
      }
      let updated = null;
      await mutate((db) => {
        const user = findUserById(db, current.id);
        if (!user) return null;
        user.passwordHash = bcrypt.hashSync(newPassword, 10);
        user.tokenVersion = (user.tokenVersion ?? 0) + 1;
        updated = user;
        return db;
      });
      if (!updated) return fail(res, 401, "UNAUTHENTICATED", "Please sign in again.");
      const { token, maxAge } = signSession(updated, true);
      setSessionCookie(res, token, maxAge);
      return ok(res, 200, { user: toSelfUser(updated) });
    }

    if (body.action === "delete") {
      const password = String(body.password || "");
      const confirmUsername = String(body.confirmUsername || "").trim().toLowerCase();
      if (!await bcrypt.compare(password, current.passwordHash)) {
        return fail(res, 401, "INVALID_CREDENTIALS", "The password is incorrect.", "password");
      }
      if (confirmUsername !== current.username) {
        return fail(res, 400, "VALIDATION_ERROR", "Type your username exactly to confirm.", "confirmUsername");
      }
      await mutate((db) => {
        db.users = db.users.filter((user) => user.id !== current.id);
        return db;
      });
      clearSessionCookie(res);
      return ok(res, 200, { deleted: true });
    }

    return fail(res, 400, "VALIDATION_ERROR", "Unknown update action.", "action");
  } catch (error) {
    console.error("Account update failed");
    return fail(res, 500, "SERVER_ERROR", "Something went wrong. Please try again.");
  }
}
