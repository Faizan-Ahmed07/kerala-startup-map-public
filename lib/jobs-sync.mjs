import {supabaseRest} from "./supabase-rest.mjs";
import {readCareersPage} from "./careers-reader.mjs";

const LOCAL = /kerala|kochi|cochin|ernakulam|trivandrum|thiruvananthapuram|kozhikode|calicut|thrissur|kollam|kannur|kottayam|alappuzha|palakkad|malappuram|technopark|infopark|remote|anywhere/i;

export function boardOf(url = "") {
  let m;
  if ((m = url.match(/greenhouse\.io\/(?:embed\/job_board\?for=)?([\w-]+)/i)) && m[1] !== "embed") return ["greenhouse", m[1]];
  if ((m = url.match(/jobs\.lever\.co\/([\w-]+)/i))) return ["lever", m[1]];
  if ((m = url.match(/jobs\.ashbyhq\.com\/([\w.-]+)/i))) return ["ashby", m[1]];
  return null;
}

const getJson = async url => {
  const r = await fetch(url, {signal: AbortSignal.timeout(8000), headers: {accept: "application/json"}});
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
};

async function fetchBoard([ats, board]) {
  if (ats === "greenhouse") {
    const d = await getJson(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs`);
    return (d.jobs || []).map(j => ({title: j.title, location: j.location?.name || "", url: j.absolute_url}));
  }
  if (ats === "lever") {
    const d = await getJson(`https://api.lever.co/v0/postings/${board}?mode=json`);
    return (d || []).map(j => ({title: j.text, location: j.categories?.location || "", url: j.hostedUrl, commitment: j.categories?.commitment || ""}));
  }
  const d = await getJson(`https://api.ashbyhq.com/posting-api/job-board/${board}`);
  return (d.jobs || []).filter(j => j.isListed !== false).map(j => ({title: j.title, location: j.location || "", url: j.jobUrl, commitment: j.employmentType || ""}));
}

const LOCAL_OK = j => !j.location || LOCAL.test(j.location);

async function saveJobs(listing, jobs, source, today) {
  const rows = jobs
    .filter(j => j.title && /^https:\/\//.test(j.url || "") && LOCAL_OK(j))
    .slice(0, 100)
    .map(j => ({
      listing_id: listing.id, company: listing.name, title: j.title.slice(0, 140), location: (j.location || "").slice(0, 100),
      url: j.url, kind: /intern/i.test(j.title + " " + (j.commitment || "")) ? "Internship" : "Job",
      posted_at: today, source, status: "approved", last_seen: today,
    }));
  if (rows.length) {
    const up = await supabaseRest("jobs?on_conflict=company,title,url", {
      method: "POST", body: rows, headers: {Prefer: "resolution=merge-duplicates,return=minimal"},
    });
    if (!up.ok) throw new Error("upsert " + up.status);
  }
  await supabaseRest(`jobs?listing_id=eq.${listing.id}&source=eq.${source}&last_seen=lt.${today}`, {method: "DELETE"});
  const left = await supabaseRest(`jobs?listing_id=eq.${listing.id}&status=eq.approved&select=kind&limit=200`);
  const live = left.ok ? await left.json() : [];
  await supabaseRest(`listings?id=eq.${listing.id}`, {
    method: "PATCH", body: {hiring: live.length > 0, internship: live.some(r => r.kind === "Internship")},
  });
  return rows.length;
}

// 1) company job boards (Greenhouse/Lever/Ashby), 2) a rotating slice of companies' own careers pages.
export async function syncJobs({budgetMs = 45000, pagesPerRun = 30} = {}) {
  const started = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  const res = await supabaseRest("listings?status=eq.approved&careers=not.is.null&select=id,name,careers&order=id.asc&limit=2000");
  if (!res.ok) throw new Error("listings " + res.status);
  const all = (await res.json()).map(l => ({...l, board: boardOf(l.careers)}));
  const summary = {boards: 0, pages: 0, jobs: 0, failed: 0};

  for (const t of all.filter(l => l.board)) {
    if (Date.now() - started > budgetMs) break;
    summary.boards++;
    try { summary.jobs += await saveJobs(t, await fetchBoard(t.board), "ats", today); } catch { summary.failed++; }
  }

  const plain = all.filter(l => !l.board);
  const day = Math.floor(Date.now() / 86400000);
  const start = plain.length ? (day * pagesPerRun) % plain.length : 0;
  const slice = Array.from({length: Math.min(pagesPerRun, plain.length)}, (_, i) => plain[(start + i) % plain.length]);
  for (let i = 0; i < slice.length; i += 6) {
    if (Date.now() - started > budgetMs) break;
    await Promise.all(slice.slice(i, i + 6).map(async t => {
      const {ok, jobs} = await readCareersPage(t.careers);
      summary.pages++;
      if (!ok) { summary.failed++; return; }
      try { summary.jobs += await saveJobs(t, jobs, "careers", today); } catch { summary.failed++; }
    }));
  }
  return summary;
}
