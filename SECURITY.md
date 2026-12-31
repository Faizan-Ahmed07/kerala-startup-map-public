# Security

Please report vulnerabilities **privately**: email nidal.hike@gmail.com, or use GitHub's "Report a vulnerability" button on the Security tab. Do not open a public issue for a security problem.

- You will get a reply within a few days.
- Please do not test against real users' data or the live admin page beyond what is needed to show the problem.

## What lives where
- Secrets (database service key, admin token, cron secret, CAPTCHA key) live only in the hosting provider's environment variables. They are never in this repository.
- The browser only ever reads approved rows. All writes go through server routes that validate input, check the request origin, rate-limit, and (when configured) verify a Cloudflare Turnstile CAPTCHA.
- The admin page uses a signed, HttpOnly, SameSite=Strict cookie.
- Server code that fetches company websites (`lib/safe-fetch.mjs`) only follows public https addresses and re-checks every redirect.

If you find a leaked key or password in this repository or its history, tell us right away so it can be rotated.
