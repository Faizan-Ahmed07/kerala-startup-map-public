# Kerala Startup Map

A free, open map of startups and tech companies in Kerala, India. Search by name, sector or district, see where companies are, and find who is hiring.

**Live site:** https://kerala-startup-map.vercel.app

![Kerala Startup Map on a laptop, showing made-up sample data](docs/img/map-desktop.png)

<img src="docs/img/map-mobile.png" alt="The same map on a phone" width="240">

The screenshots show the made-up sample data that ships with this repo. They are not real companies. (Map tiles load from OpenStreetMap when you run it with internet access.)

> Independent community project. **Not affiliated with or endorsed by the Kerala Startup Mission (KSUM)**, Technopark, Infopark or any government body. See [DATA_TERMS.md](DATA_TERMS.md).

## Why this exists
Kerala has thousands of startups, but finding them, knowing where they are and seeing who is hiring is hard. This map puts them in one place, with a link to a public source for every listing.

## What it does
- Map and list of companies, with district, sector and type filters.
- Every listing links to the public page it came from. Listings with no source are hidden.
- Pins are labelled honestly: confirmed, approximate (placed from the registered address), or no pin.
- Founders can claim a listing and post jobs. A human reviews every submission in `/admin` before it shows.
- A nightly job reads company careers pages (obeying robots.txt) for openings.

## Run it in 2 minutes (no keys needed)
You need [Node.js](https://nodejs.org) 20 or newer.
```bash
git clone https://github.com/nidalahmd/kerala-startup-map-public.git
cd kerala-startup-map-public
npm ci
npm run dev
```
Open http://localhost:3000. With no settings, the app shows made-up sample data from `lib/sample-data.js`.

```bash
npm test         # unit tests
npm run build    # production build (works without any keys)
```

## Use your own database (optional)
1. Create a free [Supabase](https://supabase.com) project.
2. Run `supabase/schema.sql` in its SQL editor.
3. Copy `.env.example` to `.env.local` and fill it in. Never commit that file.

| Variable | What it is |
|---|---|
| `SUPABASE_URL` | Your project URL |
| `SUPABASE_SERVICE_KEY` | Server-only key. Never expose it in the browser |
| `ADMIN_TOKEN` | Admin password, 16+ characters |
| `CRON_SECRET` | Protects the nightly sync routes, 32+ characters |
| `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional Cloudflare bot check for the forms. Set both or neither |

## How it is built
Next.js (App Router) · React · Leaflet + OpenStreetMap · Supabase (Postgres, with row-level security) · Vercel.

```
app/          pages and API routes (submit forms, admin, nightly sync)
components/   the map, forms, loading animation
lib/          data loading, validation, safe fetching, importers, sample data
supabase/     schema.sql
scripts/      helper scripts
tests/        unit tests
```

## Roadmap
- [ ] Better mobile map and list layout
- [ ] Malayalam translation of the interface
- [ ] Accessibility pass (keyboard, screen reader, contrast)
- [ ] Per-listing "suggest a fix" form
- [ ] More public data sources that allow reuse, each with a clear licence
- [ ] Tests for the importers and the admin routes
- [ ] Easier self-hosting guide

Good first issues are labelled [`good first issue`](https://github.com/nidalahmd/kerala-startup-map-public/labels/good%20first%20issue).

## Contributing and security
See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [SECURITY.md](SECURITY.md).

## Licence
Code: [MIT](LICENSE). Data: see [DATA_TERMS.md](DATA_TERMS.md). District outlines: geoBoundaries (CC BY 4.0). Map tiles: © OpenStreetMap contributors.

Made by [Nidal Ahammed](https://www.linkedin.com/in/nidal-ahammed-t).
