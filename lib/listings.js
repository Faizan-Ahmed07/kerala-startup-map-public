import {SAMPLE_LISTINGS} from "./sample-data";

function yearsBefore(today, years) {
  const cutoff = new Date(today);
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - years);
  if (cutoff.getUTCMonth() !== today.getUTCMonth()) cutoff.setUTCDate(0);
  return cutoff.toISOString().slice(0, 10);
}

const hasVerifiedLocation = row => Boolean(row.location_verified_at && /^https:\/\//.test(row.location_source_url || "")
  && Number.isFinite(row.lat) && Number.isFinite(row.lng));

const hasApproxPin = row => !hasVerifiedLocation(row) && [1, 2].includes(row.geo_approx) && Number.isFinite(row.lat) && Number.isFinite(row.lng);

const shape = (row, today, establishedCutoff, activityCutoff) => compact({
  id: row.id, name: row.name, city: row.city, district: row.district,
  sector: row.sector || "", stage: row.stage || "", fundingMn: row.funding_mn,
  founded: row.founded, type: row.type,
  lat: hasVerifiedLocation(row) || hasApproxPin(row) ? row.lat : null, lng: hasVerifiedLocation(row) || hasApproxPin(row) ? row.lng : null, locationVerified: hasVerifiedLocation(row),
  approxPin: hasApproxPin(row) ? row.geo_approx : null,
  place: row.place || row.city || "", address: row.address || null, website: row.website, description: row.description || "",
  careers: row.careers, linkedin: row.linkedin, ats: row.ats, slug: row.slug,
  hiring: row.hiring, internship: row.internship, ksumUid: row.ksum_uid, ksumProfileUrl: row.ksum_profile_url,
  sourceName: row.source_name, sourceUrl: row.source_url,
  locationVerifiedAt: row.location_verified_at, locationSourceUrl: hasVerifiedLocation(row) ? row.location_source_url : null,
  establishedAndRecentlyActive: Boolean(row.operating_since_source_url && row.activity_source_url
    && row.operating_since && row.operating_since <= establishedCutoff
    && row.activity_evidence_date && row.activity_evidence_date >= activityCutoff
    && row.activity_evidence_date <= today),
});

// Leaves out empty fields so thousands of listings stay small on the wire.
function compact(o) {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== "" && v !== false));
}

export async function getListings() {
  const {SUPABASE_URL: url, SUPABASE_SERVICE_KEY: key} = process.env;
  // No database configured: show the made-up sample listings so the app still runs.
  if (!url || !key) return {listings: SAMPLE_LISTINGS, available: true, sample: true};
  try {
    const rows = [];
    let lastId = 0;
    while (true) {
      const endpoint = new URL("/rest/v1/listings", url);
      endpoint.search = new URLSearchParams({
        status: "eq.approved", id: "gt." + lastId, order: "id.asc", limit: "1000",
      });
      const response = await fetch(endpoint, {
        headers: {apikey: key, Authorization: "Bearer " + key},
        next: {revalidate: 300, tags: ["listings"]},
      });
      if (!response.ok) throw new Error("Could not load the directory");
      const page = await response.json();
      if (page.length === 0) break;
      rows.push(...page);
      lastId = page.at(-1).id;
    }
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const establishedCutoff = yearsBefore(now, 3);
    const activityCutoff = yearsBefore(now, 1);
    return {listings: rows.filter(row => /^https:\/\//.test(row.source_url || "")).map(row => shape(row, today, establishedCutoff, activityCutoff)), available: true};
  } catch {
    return {listings: [], available: false};
  }
}
