import {revalidateTag} from "next/cache";
import {field, KERALA_DISTRICTS, isKsumProfile} from "../../../lib/ksum.mjs";
import {domainMatch} from "../../../lib/validate.mjs";
import {isAdmin} from "../../../lib/admin-auth.mjs";
import {sameOrigin} from "../../../lib/security.mjs";
import {supabaseRest} from "../../../lib/supabase-rest.mjs";

const noStore = {"Cache-Control": "no-store"};
const unauthorized = () => Response.json({error: "Unauthorized"}, {status: 401, headers: noStore});

export async function GET(request) {
  if (!isAdmin(request)) return unauthorized();
  try {
    const result = await supabaseRest("startup_requests?status=eq.pending&select=*&order=id.asc&limit=100");
    if (result.ok) {
      const rows = await result.json();
      const ids = [...new Set(rows.map(r => r.listing_id).filter(Boolean))];
      let byId = {};
      if (ids.length) {
        const l = await supabaseRest(`listings?id=in.(${ids.join(",")})&select=id,name,website,description,careers,linkedin`);
        if (l.ok) byId = Object.fromEntries((await l.json()).map(x => [x.id, x]));
      }
      return Response.json(rows.map(r => {
        const listing = byId[r.listing_id] || null;
        return {...r, listing, domainMatch: listing?.website ? domainMatch(r.work_email || "", listing.website) : false};
      }), {headers: noStore});
    }
  } catch {}
  return Response.json({error: "Could not load the review queue."}, {status: 503, headers: noStore});
}

export async function POST(request) {
  if (!isAdmin(request)) return unauthorized();
  if (!sameOrigin(request)) return Response.json({error: "Not allowed."}, {status: 403});
  const body = await request.json().catch(() => null);
  if (!Number.isSafeInteger(body?.id) || body.id < 1 || !["approve", "reject"].includes(body.action)) {
    return Response.json({error: "Invalid review decision."}, {status: 400});
  }

  let rpc = "review_request", args = {request_id: body.id, decision: body.action};
  if (body.kind === "startup") {
    const profile_url = field(body.profileUrl, 250), verified_name = field(body.name, 120);
    const verified_district = field(body.district, 40), verified_sector = field(body.sector, 80);
    if (body.action === "approve" && (!body.confirmed || !isKsumProfile(profile_url) ||
      !verified_name || !KERALA_DISTRICTS.includes(verified_district))) {
      return Response.json({error: "Confirm the official KSUM record and the submitter’s connection."}, {status: 400});
    }
    rpc = "review_ksum_request";
    args = {request_id: body.id, decision: body.action, profile_url, verified_name, verified_district, verified_sector};
  }

  try {
    const result = await supabaseRest("rpc/" + rpc, {method: "POST", body: args});
    if (result.ok) {
      if (body.action === "approve") { revalidateTag("listings", "max"); revalidateTag("jobs", "max"); }
      return Response.json({ok: true}, {headers: noStore});
    }
    const detail = await result.json().catch(() => null);
    if (detail?.code === "23505" || detail?.code === "P0001") {
      return Response.json({error: detail?.message || "This request was already reviewed or conflicts with an existing record."}, {status: 409});
    }
  } catch {}
  return Response.json({error: "Could not save the review decision."}, {status: 503});
}
