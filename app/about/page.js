import Doc from "../../components/Doc";
import {SITE} from "../../lib/site.mjs";
export const metadata = {title: "About", description: "Why the Kerala Startup Map exists and how it works."};
export default function Page() {
  return <Doc title="About Kerala Startup Map">
    <p>A few months ago I was looking for internships. Bangalore had a startup map. Hyderabad had one too. Kerala did not. So I built it.</p>
    <p>This is a free, open map of Kerala’s startups, IT companies, hubs and investors, with openings where companies publish them. It is a first version, and it gets better with your help.</p>
    <h2>Where the information comes from</h2>
    <p>Startup listings come from the Kerala Startup Mission directory, the Infopark and Technopark company directories, OpenStreetMap, and founders who add themselves. Job openings come from the public job boards companies link from their own careers pages, and from founders who post them. Every submission is reviewed by a person before it appears.</p>
    <h2>Are you a founder?</h2>
    <p>Open your company on the map and tap “Is this your startup? Claim it” to correct your details, or “Post a job” to list an opening.</p>
    <h2>Connect</h2>
    <p>Built by {SITE.maker}. Ideas, corrections or collaborations are welcome: <a href={"mailto:" + SITE.email}>{SITE.email}</a> or <a href={SITE.linkedin} target="_blank" rel="noreferrer noopener">LinkedIn</a>.</p>
  </Doc>;
}
