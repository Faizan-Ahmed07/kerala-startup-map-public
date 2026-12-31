import {revalidateTag} from "next/cache";
import {safeEqual} from "../../../../lib/admin-auth.mjs";
import {findLinkedin} from "../../../../lib/linkedin-finder.mjs";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Nightly: picks up each company's own LinkedIn page link from its website.
export async function GET(request) {
  const s = process.env.CRON_SECRET;
  if (!s || !safeEqual(request.headers.get("authorization") || "", `Bearer ${s}`)) {
    return Response.json({error: "Unauthorized"}, {status: 401});
  }
  try {
    const result = await findLinkedin();
    revalidateTag("listings", "max");
    return Response.json({ok: true, ...result});
  } catch { return Response.json({ok: false}, {status: 500}); }
}
