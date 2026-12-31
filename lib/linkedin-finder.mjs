import {fetchPublicPage} from "./careers-reader.mjs";
import {supabaseRest} from "./supabase-rest.mjs";

const SKIP = new Set(["linkedin", "company", "showcase", "school", "share", "sharing", "login", "signup", "feed", "jobs"]);

// Finds the company's own LinkedIn page link on its website (the link the company itself publishes).
// Accepts it only when the site links exactly one company page, so we never guess.
export function linkedinFrom(html) {
  const slugs = new Set();
  for (const m of html.matchAll(/https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/company\/([A-Za-z0-9_%.-]{2,100})/gi)) {
    const slug = m[1].replace(/\.+$/, "");
    if (!SKIP.has(slug.toLowerCase())) slugs.add(slug);
  }
  return slugs.size === 1 ? `https://www.linkedin.com/company/${[...slugs][0]}` : "";
}

export async function findLinkedin({budgetMs = 45000, perRun = 80} = {}) {
  const started = Date.now();
  const res = await supabaseRest("listings?status=eq.approved&website=not.is.null&linkedin=is.null&type=in.(Startup,Company)&select=id,website&order=id.asc&limit=3000");
  if (!res.ok) throw new Error("listings " + res.status);
  const todo = await res.json();
  const day = Math.floor(Date.now() / 86400000);
  const start = todo.length ? (day * perRun) % todo.length : 0;
  const slice = Array.from({length: Math.min(perRun, todo.length)}, (_, i) => todo[(start + i) % todo.length]);
  const out = {checked: 0, found: 0};
  for (let i = 0; i < slice.length; i += 8) {
    if (Date.now() - started > budgetMs) break;
    await Promise.all(slice.slice(i, i + 8).map(async l => {
      out.checked++;
      const html = await fetchPublicPage(l.website);
      const url = html ? linkedinFrom(html) : "";
      if (!url) return;
      const r = await supabaseRest(`listings?id=eq.${l.id}&linkedin=is.null`, {method: "PATCH", body: {linkedin: url}});
      if (r.ok) out.found++;
    }));
  }
  return out;
}
