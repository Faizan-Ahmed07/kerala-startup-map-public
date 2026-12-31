import Doc from "../../components/Doc";
import {SITE} from "../../lib/site.mjs";
export const metadata = {title: "FAQ", description: "Common questions about the Kerala Startup Map."};
const Q = [
  ["How do I add my startup?", "Use “Add startup” on the map. You need your KSUM Unique ID and a work email. We check it against the official KSUM directory before publishing."],
  ["My company is listed but the details are wrong.", "Open it on the map, tap “Claim it”, and send the corrections from an email at your company’s website."],
  ["How do I list a job or internship?", "Open your company on the map and tap “Post a job”. After a quick review it shows on the map and in Jobs."],
  ["Why are some companies missing websites or addresses?", "Some official directories do not publish them. Founders can fill the gaps by claiming their listing."],
  ["Does it cost anything?", "No. Listing and browsing are free."],
  ["Where are the jobs from?", "From company job boards (Greenhouse, Lever, Ashby) that they link from their careers page, and from founders. We do not copy LinkedIn or Naukri."],
  ["How often is it updated?", "Job boards refresh every night. New listings appear as soon as they are approved."],
];
export default function Page() {
  return <Doc title="Frequently asked questions">
    {Q.map(([q, a]) => <section key={q}><h2>{q}</h2><p>{a}</p></section>)}
    <p>Still stuck? Email <a href={"mailto:" + SITE.email}>{SITE.email}</a>.</p>
  </Doc>;
}
