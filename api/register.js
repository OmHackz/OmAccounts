import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { mutate, findUserByUsername, findUserByEmail, toSelfUser } from "./_lib/db.js";
import { signSession, setSessionCookie } from "./_lib/auth.js";
import { validateUsername, validateEmail, validatePassword, validateDob, AVATAR_COLORS } from "./_lib/validate.js";
import { applyCors, handlePreflight } from "./_lib/cors.js";
import { checkIpLimit } from "./_lib/ratelimit.js";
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
  if (!checkIpLimit(req, "register", 10)) {
    return fail(res, 429, "RATE_LIMITED", "Too many attempts. Try again later.");
  }

  try {
    const body = await readJson(req, res);
    if (!body) return;
    const username = String(body.username || "").trim().toLowerCase();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const confirmPassword = String(body.confirmPassword || "");
    const dob = String(body.dob || "");

    const usernameError = validateUsername(username);
    if (usernameError) return fail(res, 400, "VALIDATION_ERROR", usernameError, "username");
    const emailError = validateEmail(email);
    if (emailError) return fail(res, 400, "VALIDATION_ERROR", emailError, "email");
    const passwordError = validatePassword(password, username) || validatePassword(password, email);
    if (passwordError) return fail(res, 400, "VALIDATION_ERROR", passwordError, "password");
    if (password !== confirmPassword) {
      return fail(res, 400, "VALIDATION_ERROR", "Passwords do not match.", "confirmPassword");
    }
    const dobError = validateDob(dob);
    if (dobError) return fail(res, 400, dobError.code, dobError.message, dobError.field);

    let createdUser = null;
    await mutate((db) => {
      if (findUserByUsername(db, username)) {
        throw new Error("USERNAME_TAKEN");
      }
      if (findUserByEmail(db, email)) {
        throw new Error("EMAIL_TAKEN");
      }
      const now = new Date().toISOString();
      createdUser = {
        id: randomUUID(),
        username,
        email,
        passwordHash: bcrypt.hashSync(password, 10),
        dob,
        displayName: username,
        bio: "",
        avatarColor: AVATAR_COLORS[0],
        createdAt: now,
        lastLoginAt: now,
        tokenVersion: 0,
        failedLogins: 0,
        lockedUntil: null
      };
      db.users.push(createdUser);
      return db;
    }).catch((error) => {
      if (error.message === "USERNAME_TAKEN") throw error;
      if (error.message === "EMAIL_TAKEN") throw error;
      throw error;
    });

    const { token, maxAge } = signSession(createdUser, Boolean(body.remember));
    setSessionCookie(res, token, maxAge);
    return ok(res, 201, { user: toSelfUser(createdUser) });
  } catch (error) {
    if (error.message === "USERNAME_TAKEN") {
      return fail(res, 409, "USERNAME_TAKEN", "That username is already taken.", "username");
    }
    if (error.message === "EMAIL_TAKEN") {
      return fail(res, 409, "EMAIL_TAKEN", "That email is already registered.", "email");
    }
    console.error("Register failed");
    return fail(res, 500, "SERVER_ERROR", "Something went wrong. Please try again.");
  }
}
