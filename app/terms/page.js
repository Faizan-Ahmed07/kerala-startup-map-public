import Doc from "../../components/Doc";
import {SITE} from "../../lib/site.mjs";
export const metadata = {title: "Terms", description: "Terms of use for the Kerala Startup Map."};
export default function Page() {
  return <Doc title="Terms of use">
    <p>Last updated: 30 December 2026.</p>
    <p>The Kerala Startup Map is a free community directory provided as is. We try to keep it accurate but cannot guarantee that every listing, location or job is correct or current. Check details before you travel or apply.</p>
    <p>If you submit information you confirm it is accurate and that you are allowed to share it. Do not submit spam, misleading or unlawful content. We may edit or remove any listing.</p>
    <p>Listings are not endorsements. This project is independent and not affiliated with the Kerala Startup Mission, Technopark, Infopark or any government body. Company names and logos belong to their owners.</p>
    <p>Map data © OpenStreetMap contributors. Questions: <a href={"mailto:" + SITE.email}>{SITE.email}</a>.</p>
  </Doc>;
}
