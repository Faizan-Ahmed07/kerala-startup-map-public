# Contributing to Kerala Startup Map

Thank you for helping. The maintainer reviews every pull request, and nothing is merged without that review. You do not need permission to open one.

## Easy ways to help (no code)
- Spot a wrong or missing listing on the live site? Open an issue with the company name and a link to a public page that shows the right fact.
- Own a startup? Use "Claim this startup" on the live site.
- Improve the docs or fix a typo.

## Run it on your computer
```bash
git clone https://github.com/nidalahmd/kerala-startup-map-public.git
cd kerala-startup-map-public
npm ci
npm run dev        # http://localhost:3000, shows made-up sample data
```
You do **not** need a database or any keys. With no environment variables the app shows the sample data in `lib/sample-data.js`.

Before you open a pull request:
```bash
npm run build      # must pass
npm test           # must pass
```

## Pull request rules
1. One small change per pull request. Explain what and why in plain words.
2. Never commit passwords, keys, tokens, `.env` files or personal data.
3. Do not add real company data in bulk. See `DATA_TERMS.md`.
4. Do not scrape LinkedIn, Naukri or Google Maps.
5. By sending a pull request you agree your code is released under the MIT licence in `LICENSE`.

## Using your own database (optional)
Create a free Supabase project, run `supabase/schema.sql` in its SQL editor, then copy `.env.example` to `.env.local` and fill it in. Keep that file private.

See `CODE_OF_CONDUCT.md`. Security problems: see `SECURITY.md`.
