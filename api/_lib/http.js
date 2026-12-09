export function ok(res, status, data) {
  return res.status(status).json({ ok: true, data });
}

export function fail(res, status, code, message, field) {
  const error = { code, message };
  if (field) error.field = field;
  return res.status(status).json({ ok: false, error });
}

export function guardMethod(req, res, allowed) {
  if (!allowed.includes(req.method)) {
    res.setHeader("Allow", allowed.join(", "));
    fail(res, 405, "METHOD_NOT_ALLOWED", "Method not allowed");
    return false;
  }
  return true;
}

export async function readJson(req, res) {
  if (!req.body || typeof req.body !== "object") {
    fail(res, 400, "INVALID_JSON", "Invalid JSON body.");
    return null;
  }
  return req.body;
}
