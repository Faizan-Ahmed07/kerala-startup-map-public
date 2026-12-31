import {KERALA_DISTRICTS, KSUM_DIRECTORY} from "./ksum.mjs";
import {supabaseRest} from "./supabase-rest.mjs";

// Reads the public Kerala Startup Mission directory (robots.txt allows everything) and keeps our list in step with it.
const UA = "KeralaStartupMapBot/1.0 (+https://kerala-startup-map.vercel.app/about)";
const SOURCE = "Kerala Startup Mission";

export const SECTORS = ["Mobility", "Media and Entertainment", "Other", "Energy", "Consumer Goods", "Healthcare", "Agriculture and Life Sciences",
  "Electronics and Communication", "Aerospace and Defense", "Banking, Financial Services and Insurance", "Climate", "Construction",
  "Education", "Food processing", "IT/ITeS", "Retail"];

const SECTOR_MAP = {
  "Mobility": "Mobility & Logistics", "Media and Entertainment": "Gaming & Media", "Other": "Other", "Energy": "Climate & Energy",
  "Consumer Goods": "Consumer & Retail", "Healthcare": "Healthtech", "Agriculture and Life Sciences": "Agritech",
  "Electronics and Communication": "IoT & Robotics", "Aerospace and Defense": "Aerospace & Space",
  "Banking, Financial Services and Insurance": "Fintech", "Climate": "Climate & Energy", "Construction": "Construction & Real Estate",
  "Education": "Edtech", "Food processing": "Consumer & Retail", "IT/ITeS": "IT / Software", "Retail": "Consumer & Retail",
};

// Districts the directory cuts off at 1,000 results are read one sector at a time.
export const SLICES = KERALA_DISTRICTS.flatMap(d => ["Ernakulam", "Thiruvananthapuram"].includes(d)
  ? SECTORS.map(s => ({district: d, sector: s})) : [{district: d}]);

const ENTITIES = {amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#039": "'", nbsp: " "};
const decode = s => s.replace(/&(#?\w+);/g, (m, e) => ENTITIES[e] ?? m);
const lines = html => decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, "\n")).split("\n").map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean);

const SMALL = new Set(["and", "of", "the", "for", "in", "to", "a", "an", "by", "on"]);
const KEEP_UPPER = new Set(["AI", "IT", "IOT", "ERP", "CRM", "LLP", "OPC", "PVT", "LTD", "KSUM", "UAV", "AR", "VR", "HR", "IP", "EV", "GIS", "SAAS", "B2B", "B2C"]);
export function niceName(raw) {
  const name = raw.replace(/\s+/g, " ").trim();
  if (name !== name.toUpperCase()) return name;
  return name.split(" ").map((w, i) => {
    if (/^[A-Z]{1,2}$/.test(w) || KEEP_UPPER.has(w)) return w === "PVT" ? "Pvt" : w === "LTD" ? "Ltd" : w;
    const lower = w.toLowerCase();
    if (i > 0 && SMALL.has(lower)) return lower;
    return lower.replace(/(^|[-/(&.])([a-z])/g, (m, p, c) => p + c.toUpperCase());
  }).join(" ");
}

export const nameKey = n => n.toLowerCase().replace(/&/g, "and")
  .replace(/\b(private|pvt|limited|ltd|llp|opc|india|company|co|inc)\b/g, "").replace(/[^a-z0-9]+/g, "");

export function parseListing(html) {
  const out = [];
  for (const m of html.matchAll(/<a\s+href="(?:https:\/\/startups\.startupmission\.in)?\/startups\/([A-Za-z0-9-]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const [name, where, sector] = lines(m[2]);
    if (!name || !where || !/, Kerala$/.test(where)) continue;
    const district = where.replace(/, Kerala$/, "");
    if (!KERALA_DISTRICTS.includes(district)) continue;
    out.push({id: m[1], name, district, sector: sector || ""});
  }
  return out;
}

export function validWebsite(u) {
  try {
    const url = new URL(u);
    return /^https?:$/.test(url.protocol) && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(url.hostname) && !/(startupmission\.in|linkedin\.com|facebook\.com|instagram\.com)$/i.test(url.hostname)
      ? url.href.slice(0, 300) : "";
  } catch { return ""; }
}

export function parseProfile(html, name) {
  const w = html.match(/<a\s+href="([^"]+)"[^>]*>\s*<i[^>]*><\/i>\s*Visit website/i);
  const l = lines(html);
  const after = label => { const i = l.indexOf(label); return i >= 0 ? l[i + 1] || "" : ""; };
  const founded = Number(after("Founded"));
  let address = after("Registered office");
  const parts = address.split(",").map(x => x.trim()).filter(Boolean);
  if (parts.length > 1 && nameKey(parts[0]) === nameKey(name)) parts.shift();
  address = parts.join(", ").slice(0, 300);
  if (address.length < 8 || /^(na|n\/a|nil|none|not available)$/i.test(address)) address = "";
  return {website: w ? validWebsite(decode(w[1])) : "", address, founded: founded >= 1980 && founded <= new Date().getFullYear() ? founded : null};
}

async function get(url) {
  const r = await fetch(url, {headers: {"user-agent": UA, accept: "text/html"}, signal: AbortSignal.timeout(10000), cache: "no-store"});
  if (!r.ok) throw new Error("KSUM " + r.status);
  return r.text();
}
const pause = ms => new Promise(r => setTimeout(r, ms));

async function existing() {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const r = await supabaseRest("listings?select=name,district,ksum_profile_url&order=id.asc", {headers: {Range: `${from}-${from + 999}`}});
    if (!r.ok) throw new Error("listings " + r.status);
    const page = await r.json();
    rows.push(...page);
    if (page.length < 1000) break;
  }
  return rows;
}

// Reads one slice of the directory and adds startups we do not have yet.
export async function syncSlice(slice, {budgetMs = 40000} = {}) {
  const started = Date.now();
  const have = await existing();
  const urls = new Set(have.map(r => r.ksum_profile_url).filter(Boolean));
  const exact = new Set(have.map(r => r.name + "|" + r.district));
  const keys = new Set(have.map(r => nameKey(r.name) + "|" + r.district));
  const q = new URLSearchParams({state: "Kerala", district: slice.district});
  if (slice.sector) q.set("sector", slice.sector);
  const out = {read: 0, added: 0, skipped: 0, complete: false};
  const fresh = [];
  for (let page = 1; page < 120 && Date.now() - started < budgetMs; page++) {
    q.set("page", String(page));
    const items = parseListing(await get(`${KSUM_DIRECTORY}?${q}`));
    if (!items.length) { out.complete = true; break; }
    out.read += items.length;
    for (const it of items) {
      const url = `${KSUM_DIRECTORY}/${it.id}`;
      const name = niceName(it.name).slice(0, 120);
      const key = nameKey(name) + "|" + it.district;
      if (urls.has(url) || exact.has(name + "|" + it.district) || keys.has(key) || !nameKey(name)) { out.skipped++; continue; }
      urls.add(url); exact.add(name + "|" + it.district); keys.add(key);
      fresh.push({
        name, district: it.district, sector: SECTOR_MAP[it.sector] || "Other", type: "Startup", status: "approved",
        ksum_profile_url: url, ksum_verified_at: new Date().toISOString(), source_name: SOURCE, source_url: url,
      });
    }
    await pause(250);
  }
  for (let i = 0; i < fresh.length; i += 200) {
    const r = await supabaseRest("listings?on_conflict=ksum_profile_url", {method: "POST", body: fresh.slice(i, i + 200),
      headers: {Prefer: "resolution=ignore-duplicates,return=minimal"}});
    if (!r.ok) throw new Error("insert " + r.status);
    out.added += Math.min(200, fresh.length - i);
  }
  return out;
}

// Fills in website, registered office and founding year from each startup's own KSUM profile page.
export async function enrichProfiles({limit = 300, budgetMs = 42000} = {}) {
  const started = Date.now();
  const r = await supabaseRest(`listings?ksum_profile_url=not.is.null&ksum_checked_at=is.null&select=id,name,ksum_profile_url,website,address,founded&order=id.asc&limit=${limit}`);
  if (!r.ok) throw new Error("listings " + r.status);
  const todo = await r.json();
  const out = {checked: 0, websites: 0, addresses: 0, left: null};
  for (let i = 0; i < todo.length && Date.now() - started < budgetMs; i += 8) {
    await Promise.all(todo.slice(i, i + 8).map(async row => {
      try {
        const p = parseProfile(await get(row.ksum_profile_url), row.name);
        const patch = {ksum_checked_at: new Date().toISOString()};
        if (p.website && !row.website) { patch.website = p.website; out.websites++; }
        if (p.address && !row.address) { patch.address = p.address; out.addresses++; }
        if (p.founded && !row.founded) patch.founded = p.founded;
        const w = await supabaseRest(`listings?id=eq.${row.id}`, {method: "PATCH", body: patch});
        if (w.ok) out.checked++;
      } catch { /* try again on a later run */ }
    }));
    await pause(150);
  }
  const c = await supabaseRest("listings?ksum_profile_url=not.is.null&ksum_checked_at=is.null&select=id&limit=1", {headers: {Prefer: "count=exact", Range: "0-0"}});
  out.left = Number((c.headers.get("content-range") || "").split("/")[1]) || 0;
  return out;
}
