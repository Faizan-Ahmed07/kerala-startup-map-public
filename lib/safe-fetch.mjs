// Fetches web pages that other people gave us (company websites, careers pages) without letting
// them point the server at private or internal addresses. Redirects are followed by hand and checked.
const BLOCKED_NAME = /(^|\.)(localhost|local|internal|localdomain|home|lan|corp)$/i;

export function isPublicHttps(value) {
  let u;
  try { u = new URL(value); } catch { return false; }
  if (u.protocol !== "https:" || u.username || u.password) return false;
  if (u.port && u.port !== "443") return false;
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!host.includes(".") || BLOCKED_NAME.test(host)) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":") || /^\d+$/.test(host.replace(/\./g, ""))) return false; // IP addresses
  return /^[a-z0-9.-]+$/.test(host);
}

export async function safeFetch(url, options = {}, maxRedirects = 3) {
  let current = url;
  for (let i = 0; i <= maxRedirects; i++) {
    if (!isPublicHttps(current)) throw new Error("Blocked address");
    const r = await fetch(current, {...options, redirect: "manual"});
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
      current = new URL(r.headers.get("location"), current).href;
      continue;
    }
    return r;
  }
  throw new Error("Too many redirects");
}
