# Voya China agency site

Static bilingual website package for Cloudflare Pages.

- `index.html` and `index-en.html` are the Chinese and English homepages.
- `swt`, `itp`, `camp`, and `contact` pages are available in Chinese and English.
- `assets/` contains shared visual styles, mobile navigation, and horizontal and square Voya logos.
- The bilingual inquiry form requires both email and phone. An optional question can be included; valid submissions are sent directly to Sonia and Eric through Cloudflare Email Sending.
- Configure `CF_ACCOUNT_ID` as a production variable and `CF_EMAIL_SENDING_API_TOKEN` as an encrypted production secret in Cloudflare Pages. The token needs the Email Sending: Edit permission.
- Before launch, onboard `mail.voyayouthexchange.com` under Cloudflare Email Service > Email Sending and use `website@mail.voyayouthexchange.com` as the sender. On Workers Free, verify both consultation inboxes as destination addresses.
- The Pages Function validates required contact details on the server, limits message length, checks same-origin requests, and uses a hidden honeypot field.
- `_headers`, `robots.txt`, and `sitemap.xml` are included for Cloudflare Pages.

Publish this directory as the Cloudflare Pages project root. Program availability and sponsor-specific details should be reviewed against the current written materials before launch.
