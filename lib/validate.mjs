export const field = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");

// Returns a clean https URL or "" (blocks javascript:, http:, credentials, odd hosts).
export function httpsUrl(v, max = 300) {
  const s = field(v, max);
  if (!s) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s);
    if (u.protocol !== "https:" || u.username || u.password || !u.hostname.includes(".")) return "";
    return u.toString().slice(0, max);
  } catch { return ""; }
}

export const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 254;
const FREE = /^(gmail|yahoo|outlook|hotmail|icloud|rediffmail|proton|protonmail)\./;

// Does the email's domain belong to the company's website? Helps the reviewer.
export function domainMatch(email, website) {
  try {
    const d = email.split("@")[1]?.toLowerCase() || "";
    if (!d || FREE.test(d)) return false;
    const h = new URL(website).hostname.replace(/^www\./, "").toLowerCase();
    return d === h || d.endsWith("." + h) || h.endsWith("." + d);
  } catch { return false; }
}
