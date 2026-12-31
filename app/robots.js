import {SITE} from "../lib/site.mjs";
export default function robots() {
  return {rules: {userAgent: "*", allow: "/", disallow: ["/admin", "/api/"]}, sitemap: SITE.url + "/sitemap.xml"};
}
