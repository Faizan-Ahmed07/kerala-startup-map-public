import {revalidateTag} from "next/cache";
import {safeEqual} from "../../../../lib/admin-auth.mjs";
import {syncJobs} from "../../../../lib/jobs-sync.mjs";
import {supabaseRest} from "../../../../lib/supabase-rest.mjs";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Runs once a day from vercel.json: keeps Supabase awake and refreshes company job boards.
export async function GET(request) {
  const s = process.env.CRON_SECRET;
  if (!s || !safeEqual(request.headers.get("authorization") || "", `Bearer ${s}`)) {
    return Response.json({error: "Unauthorized"}, {status: 401});
  }
  try {
    const ping = await supabaseRest("listings?select=id&limit=1");
    const jobs = await syncJobs();
    revalidateTag("listings", "max"); revalidateTag("jobs", "max");
    return Response.json({ok: ping.ok, jobs});
  } catch {
    return Response.json({ok: false}, {status: 500});
  }
}
