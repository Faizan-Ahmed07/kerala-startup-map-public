const buckets = new Map();

export function clientIp(request) {
  const h = request.headers;
  return (h.get("x-real-ip") || h.get("x-forwarded-for") || "unknown").split(",")[0].trim().slice(0, 64);
}

// Simple per-instance limiter. Returns true when the call is allowed.
export function allow(key, limit, windowMs) {
  const now = Date.now();
  if (buckets.size > 5000) for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.reset < now) { buckets.set(key, {count: 1, reset: now + windowMs}); return true; }
  b.count += 1;
  return b.count <= limit;
}

// Cloudflare Turnstile. Active only when TURNSTILE_SECRET_KEY is set in Vercel.
export async function humanCheck(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token || typeof token !== "string") return false;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: {"Content-Type": "application/x-www-form-urlencoded"},
      body: new URLSearchParams({secret, response: token.slice(0, 2048), remoteip: ip}),
      signal: AbortSignal.timeout(5000),
    });
    return Boolean((await r.json()).success);
  } catch { return false; }
}

// Browsers send Origin on cross-site POSTs; refuse ones that are not from this site.
export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).host === request.headers.get("host"); } catch { return false; }
}
