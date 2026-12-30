# Voya China agency site

Bilingual website package for Cloudflare Workers Static Assets.

- `index.html` and `index-en.html` are the Chinese and English homepages.
- `swt`, `itp`, `camp`, and `contact` pages are available in Chinese and English.
- `assets/` contains shared visual styles, mobile navigation, and horizontal and square Voya logos.
- `src/index.js` handles direct inquiry submissions at `/api/inquiry` (exposed via `api.voyayouthexchange.com` with CORS for the main site). Email is required, plus either a phone number or a WeChat ID in the single contact field; the inquiry email records which contact method was provided, along with an optional question, to the Programs Consultation team.
- `wrangler.jsonc` serves the static files and binds Cloudflare Email Sending only to the approved Voya sender and recipients.
- `_headers`, `robots.txt`, and `sitemap.xml` are included for the static site.

The Cloudflare account must have `mail.voyayouthexchange.com` onboarded for Email Sending, and each destination address must be verified on the account's Free plan. Cloudflare Workers Builds deploys this project with `npx wrangler deploy`.
