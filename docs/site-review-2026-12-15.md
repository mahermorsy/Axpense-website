# Site review: navigation, admin sign-in, deployment (15 Dec 2026)

Local fixes only. Nothing was pushed, deployed, or changed in production or its database.

Production was checked read-only from a browser on axpense.net: page loads, GET requests, and one sign-in request with a non-existent email to reproduce the error. The server itself (SSH, compose files, `.env`) was **not** accessible from this session.

## Root causes and fixes

### 1. "Cannot reach the server" on admin sign-in

**Cause (confirmed in production):**
- `www.axpense.net` serves the site directly, with no redirect.
- The API's CORS only allows `https://axpense.net` (`Cors__Origins__0`).
- From a www page, every API call fails with `TypeError: Failed to fetch`, which the admin shows as "Can't reach the server".
- The same calls from `https://axpense.net` work: the preflight passes and login returns 401 for a wrong password.

**Not the cause:**
- The API URL in the bundle is `https://api.axpense.net`.
- The CSP `connect-src` allows `https://api.axpense.net`.

**Fixes:**
- `redirects.js`: `www.axpense.net` → `https://axpense.net` is now a 308 redirect that is always on. The Vercel domain still needs `ENFORCE_CANONICAL_HOST=true`.
- `backend/docker-compose.prod.yml` and `appsettings.json`: added `https://www.axpense.net` to CORS, for browsers that already have a www page open.
- `lib/admin/api.ts`: on another host, the error now says which address to use.

### 2. Page "stops responding" after Contact Us or Book a Demo

**Cause (reproduced locally and in production):** after the first click the URL is `/#contact-us`. Clicking any contact or demo link again, after scrolling away, does nothing, because the hash is unchanged.

**Not found:** no overlay, scroll lock, `inert`, or pointer-events problem, on desktop or mobile.

**Fix:** `components/DemoModalProvider.tsx` handles clicks on same-page `#contact-us` links and scrolls to the section.

### 3. Admin dashboard request loop

**Cause:** when `/api/analytics/dashboard` failed, `guard()` reloaded all data. The dashboard re-fetches when data changes, so it looped: about 1,600 requests in 8 s, plus error toasts.

**Fix:** `fetchDashboard` handles its own errors with no reload. Result: 6 requests.

### 4. Book a Demo link

There is now one setting for every Book a Demo button: `NEXT_PUBLIC_BOOK_DEMO_URL` (build-time, https only). It is passed through `Dockerfile` and `docker-compose.yml`. When empty, the buttons go to the Contact Us section, as today.

It covers the header, mobile menu, hero, CTA bands, pricing card, campaign landings and the coming-soon page. Contact Us always goes to the section.

## Production state (read-only observations)

| Part | Observed |
|---|---|
| Frontend | Matches commit `7cd0e6a`: the contact section, fleet-size options and phone country picker are all present. |
| Backend | Updated. The blog DTO has `content`, `coverImageUrl` and `tags`, so the `BlogMarkdownAndMedia` columns exist. The annual quote endpoint and exchange rates work: SAR is `current`. |
| Blog images | Served from `/media/{id}` (200, image/png, cached a year). One image download was slow. |
| GeoIP | **Not active.** `/api/market` returns `unknown` for a real visitor, and the page shows "Location unavailable; international pricing is shown". Egyptian visitors therefore do not see EGP pricing. |
| www | Not redirected (see 1). |
| Server internals | Not verified: deploy script, compose, `.env`, backend image tag, migration history. |

## Tested locally

The build ran on Next 16.5.1 against a contract mock API.

| Area | Result |
|---|---|
| Pages | 93 pages, EN and AR: logo goes to home in the same language, header and footer links return 200, `lang`/`dir` correct, one H1 per page, no console errors. |
| Contact links | Contact Us and Book a Demo work on desktop and mobile, on the first and second click; legacy `?demo=1` links work. |
| Language and mobile menu | The language switcher maps to the equivalent page; the mobile menu opens, navigates and closes. |
| Contact form | Double click creates one Lead (EN and AR). API outage shows an error; retry after recovery creates exactly one Lead. |
| Admin | Login works on desktop and mobile; wrong password, API unreachable and cross-origin show the right messages. |
| Blog admin | Shows 15 posts; cover upload, publishing and Markdown table render on the site. |
| Pricing | No geo, signed EG (EN/AR), signed SA, forged header, missing rate with recovery, and EGP refused outside Egypt. |
| Blog failure states | API outage returns 503 and recovers; a missing article returns 404. |
| Other checks | SEO audit has 0 errors (excluding a short local test post); `tsc` passes; exchange-rate test 1/1. |

## Not tested

- **.NET build and tests:** no SDK or NuGet access in this session. The backend change is configuration only.
- **Real backend and database:** used a contract mock instead.
- **Real email delivery.**
- **Production after the fixes:** not deployed.
- **iOS Safari:** only a Chromium mobile emulation was used.
