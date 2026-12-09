import jwt from "jsonwebtoken";
import { readDb, findUserById } from "./db.js";

const COOKIE_NAME = "om_session";
const sessionCache = new Map();

function validateSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 48) {
    throw new Error("JWT_SECRET must contain at least 48 characters");
  }
  return secret;
}

export function signSession(user, remember) {
  const secret = validateSecret();
  const maxAge = remember ? 30 * 24 * 60 * 60 : 24 * 60 * 60;
  const token = jwt.sign(
    { sub: user.id, un: user.username, tv: user.tokenVersion ?? 0 },
    secret,
    { algorithm: "HS256", issuer: "omaccounts", expiresIn: maxAge }
  );
  return { token, maxAge };
}

export function verifySession(token) {
  try {
    return jwt.verify(token, validateSecret(), {
      algorithms: ["HS256"],
      issuer: "omaccounts"
    });
  } catch {
    return null;
  }
}

function isDevelopment() {
  return process.env.ALLOW_LOCALHOST === "true" || process.env.VERCEL_ENV !== "production";
}

export function setSessionCookie(res, token, maxAge) {
  const parts = [
    `${COOKIE_NAME}=${token}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${maxAge}`
  ];
  if (!isDevelopment()) {
    parts.push("Secure");
    parts.push(`Domain=${process.env.COOKIE_DOMAIN || ".omhackz.top"}`);
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

export function clearSessionCookie(res) {
  const parts = [`${COOKIE_NAME}=`, "HttpOnly", "SameSite=Lax", "Path=/", "Max-Age=0"];
  if (!isDevelopment()) {
    parts.push("Secure");
    parts.push(`Domain=${process.env.COOKIE_DOMAIN || ".omhackz.top"}`);
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

export function parseCookieHeader(header) {
  const cookies = {};
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator > -1) {
      cookies[part.slice(0, separator).trim()] = part.slice(separator + 1).trim();
    }
  }
  return cookies;
}

export async function getUserFromRequest(req) {
  const cookies = parseCookieHeader(req.headers.cookie);
  const token = cookies[COOKIE_NAME];
  if (!token) return null;
  const payload = verifySession(token);
  if (!payload?.sub) return null;

  const cacheKey = payload.sub;
  const now = Date.now();
  const cached = sessionCache.get(cacheKey);
  let user;
  if (cached && now - cached.at < 30_000) {
    user = cached.user;
  } else {
    const db = await readDb();
    user = findUserById(db, payload.sub);
    sessionCache.set(cacheKey, { at: now, user });
  }
  if (!user || (user.tokenVersion ?? 0) !== (payload.tv ?? 0)) return null;
  return user;
}
