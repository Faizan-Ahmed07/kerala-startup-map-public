// Reads a company's own public careers page for standard "JobPosting" markup (the same data Google for Jobs reads).
// Polite by design: obeys robots.txt, identifies itself, short timeouts, small pages only.
import {SITE} from "./site.mjs";
import {safeFetch} from "./safe-fetch.mjs";

const UA = `KeralaStartupMapBot/1.0 (+${SITE.url}; ${SITE.email})`;
const robotsCache = new Map();

async function robotsAllows(pageUrl) {
  const u = new URL(pageUrl);
  let rules = robotsCache.get(u.origin);
  if (!rules) {
    rules = {ok: true, disallow: [], allow: []};
    try {
      const r = await safeFetch(u.origin + "/robots.txt", {headers: {"user-agent": UA}, signal: AbortSignal.timeout(4000)});
      if (r.status >= 500 || r.status === 401 || r.status === 403) rules.ok = false;
      else if (r.ok) {
        let applies = false, seenAgent = false;
        for (const raw of (await r.text()).slice(0, 100000).split(/\r?\n/)) {
          const line = raw.split("#")[0].trim();
          const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
          if (!m) continue;
          const key = m[1].toLowerCase(), val = m[2].trim();
          if (key === "user-agent") {
            if (seenAgent === "rules") { applies = false; }
            seenAgent = seenAgent === "rules" ? "agent" : "agent";
            const a = val.toLowerCase();
            if (a === "*" || UA.toLowerCase().startsWith(a)) applies = true;
          } else if (key === "disallow" || key === "allow") {
            seenAgent = "rules";
            if (applies && val) (key === "disallow" ? rules.disallow : rules.allow).push(val);
          }
        }
      }
    } catch { rules.ok = false; }
    robotsCache.set(u.origin, rules);
  }
  if (!rules.ok) return false;
  const path = u.pathname + u.search;
  const hit = list => list.filter(p => path.startsWith(p.replace(/\*.*$/, ""))).sort((a, b) => b.length - a.length)[0];
  const d = hit(rules.disallow), a = hit(rules.allow);
  return !d || (a && a.length >= d.length);
}

const walk = (node, out) => {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) { node.forEach(n => walk(n, out)); return; }
  const t = node["@type"];
  if (t === "JobPosting" || (Array.isArray(t) && t.includes("JobPosting"))) out.push(node);
  for (const v of Object.values(node)) if (v && typeof v === "object") walk(v, out);
};

const placeOf = j => {
  const locs = [].concat(j.jobLocation || []);
  const s = locs.map(l => [l?.address?.addressLocality, l?.address?.addressRegion].filter(Boolean).join(", ")).filter(Boolean).join(" / ");
  return (s || (j.jobLocationType === "TELECOMMUTE" ? "Remote" : "")).slice(0, 100);
};

export function extractJobs(html, pageUrl) {
  const found = [];
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { walk(JSON.parse(m[1].trim()), found); } catch {}
  }
  return found.map(j => {
    let url = pageUrl;
    try { const u = new URL(String(j.url || ""), pageUrl); if (u.protocol === "https:") url = u.toString(); } catch {}
    const title = String(j.title || "").replace(/<[^>]*>/g, "").trim().slice(0, 140);
    const type = [].concat(j.employmentType || []).join(" ");
    return {title, location: placeOf(j), url, commitment: type};
  }).filter(j => j.title);
}

// Polite fetch of one public page (robots.txt obeyed). Returns HTML text or null.
export async function fetchPublicPage(pageUrl) {
  try {
    if (!/^https:\/\//.test(pageUrl) || !(await robotsAllows(pageUrl))) return null;
    const r = await safeFetch(pageUrl, {headers: {"user-agent": UA, accept: "text/html"}, signal: AbortSignal.timeout(6000)});
    if (!r.ok || !/text\/html/i.test(r.headers.get("content-type") || "")) return null;
    return (await r.text()).slice(0, 600000);
  } catch { return null; }
}

// Returns {ok, jobs} (ok=false when the page could not be read or robots.txt forbids it).
export async function readCareersPage(pageUrl) {
  try {
    if (!/^https:\/\//.test(pageUrl) || !(await robotsAllows(pageUrl))) return {ok: false, jobs: []};
    const r = await safeFetch(pageUrl, {headers: {"user-agent": UA, accept: "text/html"}, signal: AbortSignal.timeout(6000)});
    if (!r.ok || !/text\/html/i.test(r.headers.get("content-type") || "")) return {ok: false, jobs: []};
    const html = (await r.text()).slice(0, 600000);
    return {ok: true, jobs: extractJobs(html, pageUrl)};
  } catch { return {ok: false, jobs: []}; }
}
