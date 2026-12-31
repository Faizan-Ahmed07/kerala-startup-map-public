export function supabaseRest(path, {method = "GET", body, headers = {}} = {}) {
  const {SUPABASE_URL: url, SUPABASE_SERVICE_KEY: key} = process.env;
  if (!url || !key) throw new Error("Supabase is not configured");
  return fetch(new URL("/rest/v1/" + path, url), {
    method,
    headers: {apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", ...headers},
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
}
