const buckets = new Map();

export function checkIpLimit(req, key, limit, windowMs = 60_000) {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : "") ||
    req.socket?.remoteAddress || "unknown";
  const bucketKey = `${key}:${ip}`;
  const now = Date.now();
  let bucket = buckets.get(bucketKey);
  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(bucketKey, bucket);
  }
  bucket.count += 1;
  if (bucket.count > limit) return false;

  for (const [storedKey, value] of buckets) {
    if (now >= value.resetAt) buckets.delete(storedKey);
  }
  return true;
}
