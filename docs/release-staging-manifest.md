# Axpense release staging manifest

Review contents and secrets before staging each entry. This is a candidate list, not an authorization to deploy. `AGENTS.md` is preserved separately; decide whether it belongs in the release. No credentials, local databases, backups or scratch files belong in the commit.

## Modified tracked files

- `backend/tests/Axpense.Tests/Axpense.Tests.csproj`

- `backend/docker-compose.prod.yml`

- `.github/workflows/ci.yml`
- `Dockerfile`
- `app/(admin)/admin/(panel)/blog/[id]/page.tsx`
- `app/(admin)/admin/(panel)/blog/page.tsx`
- `app/(admin)/admin/(panel)/pricing/page.tsx`
- `app/(ar)/ar/blog/[slug]/page.tsx`
- `app/(ar)/ar/blog/page.tsx`
- `app/(ar)/ar/pricing/page.tsx`
- `app/(en)/(marketing)/blog/[slug]/page.tsx`
- `app/(en)/(marketing)/blog/page.tsx`
- `app/(en)/(marketing)/pricing/page.tsx`
- `app/api/leads/route.ts`
- `app/sitemap.ts`
- `backend/src/Axpense.Api/Controllers/BlogController.cs`
- `backend/src/Axpense.Api/Controllers/PublicController.cs`
- `backend/src/Axpense.Api/Program.cs`
- `backend/src/Axpense.Core/Axpense.Core.csproj`
- `backend/src/Axpense.Core/Features/Blog/BlogCommands.cs`
- `backend/src/Axpense.Core/Features/Blog/BlogModels.cs`
- `backend/src/Axpense.Core/Features/Blog/BlogQueries.cs`
- `backend/src/Axpense.Core/Features/Blog/BlogValidators.cs`
- `backend/src/Axpense.Core/Features/Leads/LeadCommands.cs`
- `backend/src/Axpense.Core/Features/Leads/LeadModels.cs`
- `backend/src/Axpense.Domain/Entities/BlogPost.cs`
- `backend/src/Axpense.Infrastructure/Persistence/AppDbContext.cs`
- `backend/src/Axpense.Infrastructure/Persistence/Configurations/EntityConfigurations.cs`
- `backend/src/Axpense.Infrastructure/Persistence/Migrations/AppDbContextModelSnapshot.cs`
- `backend/src/Axpense.Infrastructure/Persistence/Seed/DbInitializer.cs`
- `backend/tests/Axpense.Tests/Features/ContentTests.cs`
- `components/BlogPostView.tsx`
- `components/Header.tsx`
- `components/LanguageSwitcher.tsx`
- `components/LeadForm.tsx`
- `components/blog/BlogCard.tsx`
- `components/blog/BlogCover.tsx`
- `components/home/PricingPreview.tsx`
- `components/pages/BlogIndexView.tsx`
- `components/pages/HomeView.tsx`
- `components/pricing/PricingView.tsx`
- `components/seo/Related.tsx`
- `content/blog/ar.ts`
- `content/blog/ar/fleet-total-cost-of-ownership.ts`
- `content/blog/ar/km-based-preventive-maintenance.ts`
- `content/blog/ar/vehicle-cost-per-km.ts`
- `content/blog/ar/what-is-fleet-management-software.ts`
- `content/blog/en.ts`
- `content/blog/en/daily-vehicle-inspection-checklist.ts`
- `content/blog/en/fleet-management-excel-vs-software.ts`
- `content/blog/en/fleet-spare-parts-management.ts`
- `content/blog/en/fleet-total-cost-of-ownership.ts`
- `content/blog/en/how-to-calculate-fleet-cost.ts`
- `content/blog/en/km-based-preventive-maintenance.ts`
- `content/blog/en/preventive-vs-reactive-maintenance.ts`
- `content/blog/en/reduce-vehicle-downtime.ts`
- `content/blog/en/vehicle-cost-per-km.ts`
- `content/blog/en/what-is-asset-management.ts`
- `content/blog/en/what-is-fleet-management-software.ts`
- `content/blog/index.ts`
- `content/pricing.ts`
- `content/registry.ts`
- `docker-compose.yml`
- `lib/admin/api.ts`
- `lib/admin/seed.ts`
- `lib/admin/store.tsx`
- `lib/admin/types.ts`
- `lib/blog-route.tsx`
- `lib/blog.ts`
- `lib/i18n-routes.ts`
- `lib/schema.ts`
- `next.config.js`
- `package-lock.json`
- `package.json`
- `scripts/content-stats.ts`
- `scripts/export-seeds.ts`

## Required new files

- `backend/tests/Axpense.Tests/Features/AnnualPricingServiceTests.cs`

- `docs/release-staging-manifest.md`

- `app/api/exchange-rates/route.ts`
- `app/api/market/route.ts`
- `app/api/price-quote/route.ts`
- `app/api/revalidate/route.ts`
- `app/media/[id]/route.ts`
- `backend/src/Axpense.Api/Controllers/MediaController.cs`
- `backend/src/Axpense.Api/Services/AnnualPricingService.cs`
- `backend/src/Axpense.Core/Features/Media/Media.cs`
- `backend/src/Axpense.Domain/Entities/MediaFile.cs`
- `backend/src/Axpense.Infrastructure/Persistence/Migrations/20261209082359_BlogMarkdownAndMedia.Designer.cs`
- `backend/src/Axpense.Infrastructure/Persistence/Migrations/20261209082359_BlogMarkdownAndMedia.cs`
- `backend/tests/Axpense.Tests/Features/BlogMarkdownTests.cs`
- `components/admin/BlogFields.tsx`
- `components/admin/MarkdownEditor.tsx`
- `components/blog/ArticleBody.tsx`
- `components/blog/MarkdownContent.tsx`
- `components/home/ContactSection.tsx`
- `components/pricing/LivePricingCalculator.tsx`
- `docs/blog-management.md`
- `docs/blog-upgrade-local-review.md`
- `docs/exchange-rate-local.md`
- `docs/local-contact-review.md`
- `docs/release-preparation.md`
- `lib/blog-shared.ts`
- `lib/exchange-rates.ts`
- `proxy.ts`
- `scripts/exchange-rates.test.mjs`
- `scripts/seo-blog-fixture.ts`
- `scripts/update-existing-pricing.sql`

## Excluded local scratch files

Leave these on disk: `Math.round(n`, `axpense-net@0.1.0`, `c.code`, `clear`, `code.Trim().ToUpperInvariant()`, `git`, `next`, `powershell`, `scp`, `t.Id`, and `tatus --short -- backend`. Keep all .env files, backups, database files and credentials out of Git. Review generated QA data separately.
