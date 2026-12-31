import {KERALA_DISTRICTS} from "../lib/ksum.mjs";
import {SITE, slugOf} from "../lib/site.mjs";
export default function sitemap() {
  const pages = ["", "/about", "/faq", "/contact", "/privacy", "/terms"].map(p => ({url: SITE.url + p}));
  return [...pages, ...KERALA_DISTRICTS.map(d => ({url: `${SITE.url}/district/${slugOf(d)}`}))];
}
