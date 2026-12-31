# Data terms

The MIT licence in `LICENSE` covers **the code in this repository only**. It does not cover any listing data, and this repository contains none (only made-up sample data in `lib/sample-data.js`).

## Not affiliated

Kerala Startup Map is an independent, community project. It is **not affiliated with, sponsored by or endorsed by** the Kerala Startup Mission (KSUM), Technopark, Infopark, Startup India, OpenStreetMap, Google, LinkedIn or any government body. Their names are used only to say where a fact came from. Company names and logos belong to their owners; this project does not store or publish logos.

## What the live site shows

- Facts about a company (name, district, sector, public website, registered address, year founded) with a link to the public page they came from.
- The importer in `lib/ksum-sync.mjs` reads public Kerala Startup Mission profile pages slowly, identifies itself, and keeps only those facts plus the link back. KSUM publishes no reuse licence that we could find. If you run the importer yourself, you are responsible for following the source site's terms and robots.txt, and for asking permission where needed.
- Nothing is copied from LinkedIn, Naukri or Google Maps. A LinkedIn link is stored only when the company's own website links to it.

## What is not in this repository, on purpose

- The live database and any bulk export of it.
- Bulk copies of the KSUM, Technopark or Infopark directories.
- OpenStreetMap extracts. If you add OSM-derived data, the Open Database Licence (ODbL) applies: credit "© OpenStreetMap contributors" and share derived databases under the same licence. See https://www.openstreetmap.org/copyright.
- Google place IDs and anything else that Google's terms do not let us republish.

## Maps and boundaries

- Map tiles come from OpenStreetMap's public servers: © OpenStreetMap contributors. Heavy use should go through your own tile provider (see the tile usage policy).
- District outlines (`public/districts.geojson`, `components/kerala-paths.js`) are made from geoBoundaries (gbOpen, CC BY 4.0), https://www.geoboundaries.org. Please credit them. Rebuild with `scripts/build-boundaries.mjs`.

## Contributing data

Add data only if you can link to a public page that states it. Do not paste in a whole directory. Do not add personal contact details, personal emails or phone numbers. Founders can edit their own listing through "Claim this startup".

## Removal

Own a listed company and want it changed or removed? Use "Claim this startup" or email nidal.hike@gmail.com. We act on removal requests quickly.
