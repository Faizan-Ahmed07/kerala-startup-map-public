import {revalidateTag} from "next/cache";
import {safeEqual} from "../../../../lib/admin-auth.mjs";
import {verifyBySite} from "../../../../lib/site-verify.mjs";
import {SLICES, enrichProfiles, syncSlice} from "../../../../lib/ksum-sync.mjs";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const allowed = request => {
  const got = request.headers.get("authorization") || "";
  return [process.env.CRON_SECRET, process.env.IMPORT_TOKEN].some(s => s && s.length >= 16 && safeEqual(got, `Bearer ${s}`));
};

// Nightly: reads two more slices of the Kerala Startup Mission directory for new startups, then fills in profile details.
// ?slice=N reads one named slice; ?slice=none only enriches; ?enrich=0 skips enriching.
export async function GET(request) {
  if (!allowed(request)) return Response.json({error: "Unauthorized"}, {status: 401});
  try {
    const p = new URL(request.url).searchParams;
    if (p.get("verify")) { const v = await verifyBySite({limit: Number(p.get("limit")) || 80, after: Number(p.get("after")) || 0}); revalidateTag("listings", "max"); return Response.json({ok: true, v}); }
    const day = Math.floor(Date.now() / 86400000);
    const manual = p.has("slice");
    const picked = p.get("slice") === "none" ? [] : manual ? [Number(p.get("slice"))] : [(day * 2) % SLICES.length, (day * 2 + 1) % SLICES.length];
    const slices = [];
    for (const i of picked) if (SLICES[i]) slices.push({slice: i, ...(await syncSlice(SLICES[i], {budgetMs: manual ? 45000 : 18000}))});
    const enrich = p.get("enrich") === "0" ? null : await enrichProfiles({budgetMs: manual ? (picked.length ? 8000 : 45000) : 25000, limit: manual && !picked.length ? 400 : 300});
    revalidateTag("listings", "max");
    return Response.json({ok: true, total: SLICES.length, slices, enrich});
  } catch (e) { return Response.json({ok: false, error: String(e.message || e).slice(0, 120)}, {status: 500}); }
}
