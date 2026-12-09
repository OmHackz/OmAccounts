import { applyCors, handlePreflight, isAllowedOrigin } from "./_lib/cors.js";
import { getUserFromRequest, clearSessionCookie, parseCookieHeader } from "./_lib/auth.js";
import { toSelfUser } from "./_lib/db.js";
import { guardMethod, ok } from "./_lib/http.js";

export default async function handler(req, res) {
  applyCors(req, res);
  if (handlePreflight(req, res)) return;
  if (!guardMethod(req, res, ["GET"])) return;
  const origin = req.headers.origin;
  if (origin && !isAllowedOrigin(origin) &&
      origin !== (process.env.ACCOUNT_ORIGIN || "https://account.omhackz.top")) {
    return res.status(200).json({ ok: true, data: { loggedIn: false } });
  }

  try {
    const cookies = parseCookieHeader(req.headers.cookie);
    const user = await getUserFromRequest(req);
    if (!user) {
      if (cookies.om_session) clearSessionCookie(res);
      return ok(res, 200, { loggedIn: false });
    }
    return ok(res, 200, { loggedIn: true, user: toSelfUser(user) });
  } catch (error) {
    console.error("Session check failed");
    return ok(res, 200, { loggedIn: false });
  }
}
