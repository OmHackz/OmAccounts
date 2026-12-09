import { readDb, findUserByUsername } from "./_lib/db.js";
import { getUserFromRequest } from "./_lib/auth.js";
import { applyCors, handlePreflight } from "./_lib/cors.js";
import { guardMethod, ok, fail } from "./_lib/http.js";

export default async function handler(req, res) {
  applyCors(req, res);
  if (handlePreflight(req, res)) return;
  if (!guardMethod(req, res, ["GET"])) return;

  const origin = req.headers.origin;
  const accountOrigin = process.env.ACCOUNT_ORIGIN || "https://account.omhackz.top";
  if (origin && origin !== accountOrigin) {
    return fail(res, 403, "FORBIDDEN_ORIGIN", "Origin is not allowed.");
  }

  try {
    const username = String(req.query.u || "").trim().toLowerCase();
    if (!username) return fail(res, 400, "VALIDATION_ERROR", "Enter a username.", "u");
    const db = await readDb();
    const user = findUserByUsername(db, username);
    if (!user) return fail(res, 404, "USER_NOT_FOUND", "No user was found.");

    let isSelf = false;
    try {
      const current = await getUserFromRequest(req);
      isSelf = Boolean(current && current.id === user.id);
    } catch {}

    const sorted = [...db.users].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const memberNumber = sorted.findIndex((entry) => entry.id === user.id) + 1;
    return ok(res, 200, {
      profile: {
        username: user.username,
        displayName: user.displayName,
        bio: user.bio,
        avatarColor: user.avatarColor,
        createdAt: user.createdAt,
        memberNumber,
        isSelf
      }
    });
  } catch (error) {
    console.error("Profile lookup failed");
    return fail(res, 500, "SERVER_ERROR", "Something went wrong. Please try again.");
  }
}
