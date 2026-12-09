import { applyCors, handlePreflight, isAllowedOrigin } from "./_lib/cors.js";
import { clearSessionCookie } from "./_lib/auth.js";
import { guardMethod, ok, fail } from "./_lib/http.js";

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
  const origin = req.headers.origin;
  if (origin && !isAllowedOrigin(origin) &&
      origin !== (process.env.ACCOUNT_ORIGIN || "https://account.omhackz.top")) {
    return fail(res, 403, "FORBIDDEN_ORIGIN", "Origin is not allowed.");
  }
  clearSessionCookie(res);
  return ok(res, 200, { loggedOut: true });
}
