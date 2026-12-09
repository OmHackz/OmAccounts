import { readDb, findUserByUsername } from "./_lib/db.js";
import { validateUsername, RESERVED_USERNAMES } from "./_lib/validate.js";
import { applyCors, handlePreflight } from "./_lib/cors.js";
import { checkIpLimit } from "./_lib/ratelimit.js";
import { guardMethod, ok, fail } from "./_lib/http.js";

export default async function handler(req, res) {
  applyCors(req, res);
  if (handlePreflight(req, res)) return;
  if (!guardMethod(req, res, ["GET"])) return;
  if (!checkIpLimit(req, "check", 30)) {
    return fail(res, 429, "RATE_LIMITED", "Too many checks. Try again later.");
  }

  try {
    const username = String(req.query.username || "").trim().toLowerCase();
    const validationError = validateUsername(username);
    if (validationError) {
      const reason = RESERVED_USERNAMES.has(username) ? "reserved" : "invalid";
      return ok(res, 200, { available: false, reason });
    }
    const db = await readDb();
    if (findUserByUsername(db, username)) {
      return ok(res, 200, { available: false, reason: "taken" });
    }
    return ok(res, 200, { available: true });
  } catch (error) {
    console.error("Username check failed");
    return fail(res, 500, "SERVER_ERROR", "Something went wrong. Please try again.");
  }
}
