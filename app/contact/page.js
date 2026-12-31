import Doc from "../../components/Doc";
import {SITE} from "../../lib/site.mjs";
export const metadata = {title: "Contact", description: "Get in touch with the Kerala Startup Map."};
export default function Page() {
  return <Doc title="Contact">
    <p>Corrections, partnerships, feedback or just a hello:</p>
    <ul>
      <li>Email: <a href={"mailto:" + SITE.email}>{SITE.email}</a></li>
      <li>LinkedIn: <a href={SITE.linkedin} target="_blank" rel="noreferrer noopener">{SITE.maker}</a></li>
    </ul>
    <p>To remove or correct a listing, email us from an address at the company’s own website and we will act within a few days.</p>
  </Doc>;
}
