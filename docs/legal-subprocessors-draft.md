# Privacy policy: third-party services (draft for the owner to confirm)

Not published. This lists the outside services found in the code and configuration of the
website (`axpense-website_3`) and the SaaS (`axpense-6-gpt`, local copy, 16 Dec 2026). Code shows
what *can* be used. Production `.env` files were not read, so each row needs confirmation before
it goes into `/privacy-policy`. This is not legal advice; have the final text reviewed.

## Found in code

| Service | Used by | What it receives | How it is switched on | Confirm |
|---|---|---|---|---|
| Hosting server (provider not in the repo) | Website + SaaS | Everything: pages, leads, app data, server logs | Deploy script / server | Provider name and data location |
| Caddy (reverse proxy on the same server) | Website | Requests and IPs (access logs) | Server config | Log retention |
| SMTP email provider (host not in the repo) | SaaS | Recipient name/email, email content (password reset, notifications) | `EMAIL_PROVIDER=Smtp`, `SMTP_HOST` | Which provider |
| Cloudflare R2 | SaaS | Uploaded files (documents, photos, logos) | `FILE_STORAGE_PROVIDER=R2` | Whether R2 is live in production |
| ExchangeRate-API | Website (server) + SaaS (server) | No personal data (rate requests only) | Website: built in; SaaS: `ExchangeRates__ApiKey` | Not a personal-data processor; keep the footer attribution |
| DB-IP Country Lite | Website GeoIP gateway | No data leaves the server (local database file, downloaded monthly) | `deploy/geo` | Attribution is required (now in the footer) |
| CARTO and Esri map tiles | SaaS (Aerial view map) | Visitor IP and the map area viewed (browser requests) | Default tile URLs, `VITE_MAP_TILE_URL` | Whether to keep the free endpoints or use a paid key |
| Google Fonts | SaaS web app | Visitor IP (browser request) | `fonts.googleapis.com` in the app | Whether the app should self-host its fonts |
| Google Tag Manager / GA4 | Website | Usage data, only after cookie consent | `NEXT_PUBLIC_GTM_ID` / `NEXT_PUBLIC_GA_ID`, consent banner | Whether an ID is set in production |
| Paymob | SaaS | Billing name, email, phone, payment details | `Paymob__Enabled` (off by default; test mode only in the docs) | Not live; add only when real payments start |
| LinkedIn, Facebook | Website | Nothing (plain links, no embeds) | — | Not processors |

Not found in either codebase: Sentry or other error tracking, chat widgets, reCAPTCHA or Turnstile,
SMS or WhatsApp APIs. Telematics (GPS) vendors are also absent: the live map uses simulated data.

## Other placeholders on the legal pages (all three pages are noindex drafts)
- Privacy: `[date]`, `[List actual sub-processors here.]`, `[State your actual retention periods.]`, `[contact email]`, `[contact email / address]`.
- Terms: `[date]`, `[Specify jurisdiction …]`, `[State billing cycle, refund policy, and what happens on non-payment.]`, `[contact email / address]`.
- Cookies: `[date]`, `[contact email / address]`.
- **Billing facts in the SaaS code** that the Terms should match:
  - Sign-up is free and needs no card.
  - Access starts after operator approval; trials are granted by the team, up to 90 days.
  - Cancelling stops renewal; access continues to the end of the paid period.
  - Refund requests are reviewed by an operator.
  - Payments are not live yet.
- There are no Arabic versions of the legal pages.
