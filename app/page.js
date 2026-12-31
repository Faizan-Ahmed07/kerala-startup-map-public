import MapApp from "../components/MapApp";
import {getListings} from "../lib/listings";
import {getJobs} from "../lib/jobs";

export const revalidate = 300;

export default async function Page() {
  const [{listings, available, sample}, jobs] = await Promise.all([getListings(), getJobs()]);
  const hiring = new Set(jobs.map(j => j.listingId).filter(Boolean));
  const interns = new Set(jobs.filter(j => j.kind === "Internship").map(j => j.listingId));
  const merged = listings.map(l => ({...l, hiring: l.hiring || hiring.has(l.id), internship: l.internship || interns.has(l.id)}));
  return <MapApp listings={merged} available={available} sample={Boolean(sample)} jobs={jobs}/>;
}
