import {fetchPublicPage} from "./careers-reader.mjs";
import {supabaseRest} from "./supabase-rest.mjs";

const GENERIC = new Set(["the", "and", "technologies", "technology", "solutions", "software", "softwares", "systems", "private", "pvt", "ltd", "limited", "llp", "india", "infotech",
  "services", "global", "digital", "innovations", "labs", "lab", "web", "info", "it", "tech", "company", "group"]);

const words = s => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean);

// A page counts as evidence only when it is reachable, allowed by robots.txt and names the company.
export function namesCompany(html, name) {
  const text = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").toLowerCase().replace(/[^a-z0-9]+/g, " ");
  const key = words(name).filter(w => !GENERIC.has(w));
  const use = key.length ? key.slice(0, 2) : words(name).slice(0, 2);
  return use.length > 0 && text.includes(use.join(" ")) ;
}

export function httpsUrl(site) {
  try {
    const u = new URL(/^https?:\/\//i.test(site) ? site : "https://" + site);
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname)) return "";
    u.protocol = "https:";
    return u.href;
  } catch { return ""; }
}

// For listings with a website but no source: reads the site and records it as the source when it names the company.
export async function verifyBySite({budgetMs = 45000, limit = 80, after = 0} = {}) {
  const started = Date.now();
  const r = await supabaseRest(`listings?status=eq.approved&source_url=is.null&website=not.is.null&id=gt.${after}&select=id,name,website&order=id.asc&limit=${limit}`);
  if (!r.ok) throw new Error("listings " + r.status);
  const todo = (await r.json()).filter(x => x.website);
  const out = {tried: 0, verified: 0, failed: [], last: todo.length ? todo[todo.length - 1].id : null};
  for (let i = 0; i < todo.length && Date.now() - started < budgetMs; i += 6) {
    await Promise.all(todo.slice(i, i + 6).map(async row => {
      out.tried++;
      const url = httpsUrl(row.website);
      const html = url ? await fetchPublicPage(url) : null;
      if (!html || !namesCompany(html, row.name)) { out.failed.push(row.id); return; }
      const w = await supabaseRest(`listings?id=eq.${row.id}&source_url=is.null`, {method: "PATCH", body: {website: url, source_name: "Company website", source_url: url}});
      if (w.ok) out.verified++;
    }));
  }
  return out;
}
