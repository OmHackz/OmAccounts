import bcrypt from "bcryptjs";
import { mutate, findUserByUsername, findUserByEmail, findUserById, toSelfUser } from "./_lib/db.js";
import { signSession, setSessionCookie } from "./_lib/auth.js";
import { applyCors, handlePreflight } from "./_lib/cors.js";
import { checkIpLimit } from "./_lib/ratelimit.js";
import { isSafeRedirect } from "./_lib/redirect.js";
import { guardMethod, readJson, ok, fail } from "./_lib/http.js";

const DUMMY_HASH = "$2a$10$N9qo8uLOickgx2ZMRZoMyeIJF8d6K4n0IhNfKz9uSXoWJc7T5qVZa";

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
  if (!checkIpLimit(req, "login", 10)) {
    return fail(res, 429, "RATE_LIMITED", "Too many attempts. Try again later.");
  }

  try {
    const body = await readJson(req, res);
    if (!body) return;
    const identifier = String(body.identifier || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!identifier || !password) {
      return fail(res, 400, "VALIDATION_ERROR", "Enter your email or username and password.", "identifier");
    }

    const dbBefore = await import("./_lib/db.js").then((module) => module.readDb());
    const user = identifier.includes("@")
      ? findUserByEmail(dbBefore, identifier)
      : findUserByUsername(dbBefore, identifier);
    if (user?.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      return fail(res, 423, "ACCOUNT_LOCKED", "Account temporarily locked. Try again in 15 minutes.");
    }

    const hash = user?.passwordHash || DUMMY_HASH;
    const passwordMatches = await bcrypt.compare(password, hash);
    if (!user || !passwordMatches) {
      if (user) {
        let lockedNow = false;
        await mutate((db) => {
          const current = findUserById(db, user.id);
          if (!current) return null;
          current.failedLogins = (current.failedLogins || 0) + 1;
          if (current.failedLogins >= 5) {
            current.lockedUntil = new Date(Date.now() + 15 * 60_000).toISOString();
            lockedNow = true;
          }
          return db;
        });
        if (lockedNow) {
          return fail(res, 423, "ACCOUNT_LOCKED", "Account temporarily locked. Try again in 15 minutes.");
        }
      }
      return fail(res, 401, "INVALID_CREDENTIALS", "Invalid email/username or password.");
    }

    let loggedInUser = null;
    await mutate((db) => {
      const current = findUserById(db, user.id);
      if (!current) return null;
      current.failedLogins = 0;
      current.lockedUntil = null;
      current.lastLoginAt = new Date().toISOString();
      loggedInUser = current;
      return db;
    });
    const { token, maxAge } = signSession(loggedInUser, Boolean(body.remember));
    setSessionCookie(res, token, maxAge);
    const allowLocalhost = process.env.ALLOW_LOCALHOST === "true";
    const redirectTo = isSafeRedirect(body.redirect, allowLocalhost) ? body.redirect : "/dashboard";
    return ok(res, 200, { user: toSelfUser(loggedInUser), redirectTo });
  } catch (error) {
    console.error("Login failed");
    return fail(res, 500, "SERVER_ERROR", "Something went wrong. Please try again.");
  }
}
