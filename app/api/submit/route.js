import {field, validateStartupRequest} from "../../../lib/ksum.mjs";
import {httpsUrl, isEmail} from "../../../lib/validate.mjs";
import {allow, clientIp, humanCheck, sameOrigin} from "../../../lib/security.mjs";
import {supabaseRest} from "../../../lib/supabase-rest.mjs";

const bad = (error, status = 400) => Response.json({error}, {status});
const QUEUE_LIMIT = 500; // stops a flood of junk from filling the review queue

async function queueIsFull() {
  const r = await supabaseRest("startup_requests?status=eq.pending&select=id&limit=1", {headers: {Prefer: "count=exact", Range: "0-0"}});
  const total = Number((r.headers.get("content-range") || "").split("/")[1]);
  return r.ok && Number.isFinite(total) && total >= QUEUE_LIMIT;
}

async function approvedListing(id) {
  if (!Number.isSafeInteger(id) || id < 1) return null;
  const r = await supabaseRest(`listings?id=eq.${id}&status=eq.approved&select=id,name&limit=1`);
  return r.ok ? (await r.json())[0] || null : null;
}

export async function POST(request) {
  if (!sameOrigin(request)) return bad("Not allowed.", 403);
  if (Number(request.headers.get("content-length") || 0) > 20000) return bad("Too large.", 413);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("Invalid submission.");
  if (body.hp) return Response.json({ok: true}); // bots fill the hidden field

  const ip = clientIp(request);
  if (!allow("submit:" + ip, 6, 60 * 60 * 1000)) return bad("Too many submissions. Please try again later.", 429);
  if (!(await humanCheck(body.captcha, ip))) return bad("Please complete the human check and try again.");

  let record;
  try {
    if (await queueIsFull()) return bad("We are catching up on reviews. Please try again in a few days.", 503);
    if (body.kind === "feedback") {
      const note = field(body.note, 1500);
      if (!note) return bad("Enter your feedback.");
      record = {kind: "feedback", note};
    } else if (body.kind === "claim" || body.kind === "job") {
      const work_email = field(body.workEmail, 254).toLowerCase();
      if (!isEmail(work_email)) return bad("Enter a valid work email.");
      if (!allow("email:" + work_email, 4, 24 * 3600 * 1000)) return bad("Too many requests from this email today.", 429);
      const listingId = Number(body.listingId);
      const note = field(body.note, 800);
      let payload;
      if (body.kind === "claim") {
        payload = {
          description: field(body.description, 600), website: httpsUrl(body.website),
          careers: httpsUrl(body.careers), linkedin: httpsUrl(body.linkedin),
        };
        if (!Object.values(payload).some(Boolean)) return bad("Add at least one detail to update.");
      } else {
        const title = field(body.title, 140), url = httpsUrl(body.url);
        if (!title || !url) return bad("Enter the job title and a link starting with https://.");
        payload = {title, url, location: field(body.location, 100), jobKind: body.jobKind === "Internship" ? "Internship" : "Job"};
      }
      const listing = await approvedListing(listingId);
      if (!listing) return bad("That listing was not found.", 404);
      record = {kind: body.kind, listing_id: listingId, name: listing.name, work_email, note, payload};
    } else {
      const result = validateStartupRequest(body);
      if (result.error) return bad(result.error);
      record = result.record;
    }
    const response = await supabaseRest("startup_requests", {method: "POST", body: record});
    if (response.ok || (response.status === 409 && record.kind === "startup")) return Response.json({ok: true});
  } catch {}
  return bad("Could not save your submission. Please try again.", 503);
}
