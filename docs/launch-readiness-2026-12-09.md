# Marketing release readiness — 2026-12-09

## Local changes
- Identified product mockups and example figures as illustrative; replaced unsupported GPS and route-optimization claims with confirmed capabilities.
- Distinguished demo and contact conversion events, removed contact link values from analytics parameters, and prevented simultaneous submissions in the browser.
- Passed GA/GTM build settings through Docker and added focused analytics helper checks to CI.
- Updated the existing npm lockfile to resolve reported production dependency vulnerabilities; pre-existing local lockfile changes were retained.

## Verification
- Next.js production build succeeds; the unavailable local blog API uses the existing content fallback.
- SEO crawl: 96 local URLs, 85 sitemap URLs, zero reported errors or warnings.
- Backend test suite: 56 passed. Analytics helper tests: 2 passed. npm production audit: zero known vulnerabilities after lockfile update.
- Live homepage, Arabic homepage, robots, sitemap and SaaS login responded successfully. The live homepage did not load a Google tag during the inspected session; actual container/property configuration and consent behavior remain unverified.
- A local lead-delivery failure was displayed correctly. Successful end-to-end delivery, persistence, event delivery, and cross-domain attribution remain unverified; no production lead was submitted.

## Release blockers and next steps
- Establish the actual deployment process and authorized server access; CI in this repository builds and checks but does not define a deployment job. Do not deploy the existing mixed working tree without reviewing the pre-existing changes.
- Existing blog/media backend model changes are missing the migration described in docs/blog-management.md. Review production migration history, generate and test the required migration on an isolated database, and verify backup/recovery before any backend deployment.
- Confirm active GA4/GTM configuration, avoid duplicate container tags, and obtain authorized Search Console access before verification or sitemap submission. Configure NEXT_PUBLIC_GA_ID or NEXT_PUBLIC_GTM_ID and NEXT_PUBLIC_ENABLE_GTM at image build time as appropriate; verify consent and do not configure conflicting duplicate tags.
- Replace illustrative mockups with screenshots from an authorized isolated SaaS environment. Confirm marketing claims and pricing with the product owner.
- Obtain test-environment access and payment sandbox configuration to verify company onboarding, subscription, payment and webhook idempotency. Do not use production data or payment instruments.
- Verify production lead delivery and notifications using an authorized controlled procedure after deployment. Browser-side duplicate prevention is not server-side idempotency.

## Local follow-up — 2026-12-09
- Generated BlogMarkdownAndMedia and applied InitialCreate followed by the new migration to isolated SQL LocalDB AxpenseMarketingQA / AxpenseMigrationQA, with a synthetic existing article. The old article remained readable through the API. This is not a production database or restore.
- Created, edited, and published a synthetic article through the authenticated local API; the admin listing and editor showed it, and a browser edit reported success.
- A synthetic demo submitted from the local website returned success and produced one local database row. Another synthetic submission reached an isolated local webhook once and was persisted once; email delivery and real analytics event receipt are unverified.
- Reproduced an admin login connection error caused by a local test mismatch: the browser build targeted port 5080 while the isolated API was running on 63071. Rebuilt with NEXT_PUBLIC_API_URL=http://127.0.0.1:63071 and verified login and the database-backed dashboard. This mismatch alone does not establish the cause of any reported production issue; the existing .env.local was preserved.
- Migration has not been rehearsed against a production backup, and migration rollback removes the new columns/table. No deployment or production database modification was performed.
- Follow-up SEO crawl against the intentionally sparse QA database failed with 66 errors: the two synthetic articles are intentionally short, and many hard-coded links reference blog posts not present in that database. This is not the earlier fallback-content pass; validate internal links with a representative populated database before calling the API-backed site ready.
