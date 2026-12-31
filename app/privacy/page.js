import Doc from "../../components/Doc";
import {SITE} from "../../lib/site.mjs";
export const metadata = {title: "Privacy", description: "What data the Kerala Startup Map collects and why."};
export default function Page() {
  return <Doc title="Privacy policy">
    <p>Last updated: 30 December 2026.</p>
    <h2>What we collect</h2>
    <p>Browsing the map collects nothing about you. When you add a startup, claim a listing, post a job or send feedback, we store what you type, including your work email, so a reviewer can verify you. We do not use accounts or advertising trackers.</p>
    <h2>How we use it</h2>
    <p>Your email is used only to check and contact you about your request. It is never shown on the map and never sold or shared. Details you submit about a company (name, website, description, jobs) become public once approved.</p>
    <h2>Services involved</h2>
    <p>The site is hosted on Vercel and stores data in Supabase. Map tiles come from OpenStreetMap, and company icons are loaded from Google’s favicon service, so those providers can see your IP address as any website would. If a human check is enabled it is run by Cloudflare Turnstile.</p>
    <h2>Your choices</h2>
    <p>To see, correct or delete what you submitted, email <a href={"mailto:" + SITE.email}>{SITE.email}</a>. Submission records are deleted on request.</p>
  </Doc>;
}
