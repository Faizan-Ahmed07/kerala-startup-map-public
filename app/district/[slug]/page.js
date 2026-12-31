import Doc from "../../../components/Doc";
import {getListings} from "../../../lib/listings";
import {KERALA_DISTRICTS} from "../../../lib/ksum.mjs";
import {slugOf} from "../../../lib/site.mjs";

export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => KERALA_DISTRICTS.map(d => ({slug: slugOf(d)}));
const nameOf = slug => KERALA_DISTRICTS.find(d => slugOf(d) === slug);

export async function generateMetadata({params}) {
  const d = nameOf((await params).slug);
  return {title: `Startups in ${d}, Kerala`, description: `Startups and tech companies in ${d} district, Kerala, on the Kerala Startup Map.`};
}

export default async function Page({params}) {
  const d = nameOf((await params).slug);
  const {listings} = await getListings();
  const rows = listings.filter(l => l.district === d).sort((a, b) => a.name.localeCompare(b.name));
  const safe = u => /^https:\/\//.test(u || "") ? u : "";
  return <Doc title={`Startups and tech companies in ${d}`}>
    <p>{rows.length} listings. <a href={`/?district=${d}`}>See them on the map</a>.</p>
    <ul className="plain">
      {rows.slice(0, 400).map(l => <li key={l.id}>
        {safe(l.website) ? <a href={l.website} rel="noopener nofollow" target="_blank">{l.name}</a> : l.name}
        <span className="sub">{[l.type, l.sector, l.place].filter(Boolean).join(" · ")}</span>
      </li>)}
    </ul>
    {rows.length > 400 && <p>Showing 400 of {rows.length}. The map has them all.</p>}
  </Doc>;
}
