# Axpense release: database and deployment preparation

This is a runbook for a future approved release, not evidence that production was changed. The server script `/usr/local/sbin/deploy-axpense-website`, `/root/axpense-website/docker-compose.frontend.yml`, the deployed backend compose and its `.env.production` have not been accessed. Never print those files' secrets.

## Database gate: restored copy first

1. Stop and identify the exact production database, SQL Server version, release SHA, backups and application writers. Take a fresh SQL Server `COPY_ONLY, CHECKSUM` backup using the existing approved mechanism. Run `RESTORE VERIFYONLY ... WITH CHECKSUM`. Restore the backup to a separate isolated SQL Server instance/database with new physical file paths. Run `DBCC CHECKDB` and record counts and representative blog IDs, slugs, statuses, sections, leads and admin data. VERIFYONLY does not replace an actual restore.
2. On the restored copy inspect `sys.tables`, `sys.columns`, types, nullability, defaults, computed columns, indexes including filters, PK/FK, unique/check/default constraints, collations and Identity tables. Compare in both directions to a clean reference database created using **only** `20261001073709_InitialCreate` from the exact release source. Review data differences independently. Confirm new columns `AuthorName`, `Content`, `CoverImageAlt`, `CoverImageUrl`, `Tags` and `MediaFiles` are absent or stop and prepare a tailored migration. Compare the complete schema, not only these columns. Record the comparison and have a DBA approve it. Do not insert a baseline if anything differs or historical schema cannot be established.
3. Check whether `dbo.__EFMigrationsHistory` exists and list every row. For a confirmed exact initial-schema database with missing history only, review and execute the following SQL **on the isolated copy first**, replacing the placeholder with its exact name. An empty existing history table must have EF's exact schema. Stop on extra or unexpected migration rows. Do not use this snippet as an automated schema check:

```sql
SET XACT_ABORT ON;
IF DB_NAME() <> N'<EXACT_ISOLATED_DATABASE>' THROW 50000, 'Wrong database', 1;
BEGIN TRANSACTION;
IF OBJECT_ID(N'dbo.__EFMigrationsHistory', N'U') IS NULL
    CREATE TABLE dbo.__EFMigrationsHistory (
        MigrationId nvarchar(150) NOT NULL CONSTRAINT PK___EFMigrationsHistory PRIMARY KEY,
        ProductVersion nvarchar(32) NOT NULL
    );
IF EXISTS (SELECT 1 FROM dbo.__EFMigrationsHistory)
    THROW 50001, 'History is not empty; inspect and stop', 1;
INSERT dbo.__EFMigrationsHistory (MigrationId, ProductVersion)
VALUES (N'20261001073709_InitialCreate', N'8.0.10');
COMMIT;
```

4. Set `ConnectionStrings__Default` and a valid `Jwt__Key` in the process environment without printing them, pointing **only** to the restored database, then from the release checkout run:

```sh
dotnet ef database update --project backend/src/Axpense.Infrastructure --startup-project backend/src/Axpense.Api --configuration Release
```

Use compatible .NET/EF tools (or a reviewed migration runner built from the release SHA). Verify both history rows, all existing blog IDs/content and counts, new columns/table, image reads, and `DBCC CHECKDB`. Start the candidate backend against the restored database and verify Markdown backfill, published and draft behavior, writes, and API compatibility. Rehearse restoring the original backup to another isolated database and document timing and rollback. Database image rollback does not reverse migrations.
5. For production only after separate release approval and a fresh verified backup: put writers in maintenance mode; repeat the complete schema/history gate on the actual target; run the reviewed baseline and migration exactly once against the confirmed database, then start the matching backend, check health and data, then deploy the compatible web image. Application startup runs `MigrateAsync`: prevent the new backend starting prematurely. If the schema differs, stop; do not guess a baseline. A restore and potential loss of subsequent writes require an independently approved recovery decision.

## Local rehearsal (2026-12-11)

A COPY_ONLY backup of local `AxpensePricingReview20261210` was verified and restored as `AxpenseReleaseRehearsal20261211`, never to its source. On this known restored clone the initial history entry was removed to simulate missing history, then restored as the baseline and `dotnet ef database update` applied `20261209082359_BlogMarkdownAndMedia`. The 15 blog rows remained 15; both history rows, `BlogPosts.Content`, `MediaFiles` and `DBCC CHECKDB` were verified. This is not a comparison to production and does not validate an unknown production schema. The EF migration alone does not execute application startup backfill; separately verify backfill on a disposable copy before release.

## Deployment inspection and required configuration

The local candidate `backend/docker-compose.prod.yml` now passes `EXCHANGE_RATES_SNAPSHOT_URL` to `ExchangeRates__SnapshotUrl`; set this variable in the server-side `.env.production` only after verifying the web service URL. The checked-in backend compose has the API and SQL Server on `marketing_internal`, with the API also on external `edge`; database and API have no published host ports. The deployed backend compose and effective value have not been verified. The full-stack `docker-compose.yml` is a different topology, not proof of the deployed frontend compose.

Before changing anything, an authorized operator should read (without printing secret values):

```sh
sudo sed -n '1,240p' /usr/local/sbin/deploy-axpense-website
sudo sed -n '1,240p' /root/axpense-website/docker-compose.frontend.yml
sudo docker compose --env-file /root/axpense-website/backend/.env.production -f /root/axpense-website/backend/docker-compose.prod.yml config --services
sudo docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}'
sudo docker network inspect edge --format '{{range .Containers}}{{.Name}} {{end}}'
```

`docker compose config` without `--services` can expose interpolated secrets: do not log or share it. Determine exact backend project name, container/image, git checkout/ref, application health URL, data volume, reverse proxy and hostname resolution between the separate Compose projects. Ensure they use the same commit. CI currently builds images but does not push them; it invokes a remote `deploy SHA` command whose behavior is not verified. Define and test a revised deployment that builds the backend from that SHA, applies the database gate, verifies API health, then builds/restarts web from the same SHA. Do not guess the web service DNS name or change the remote script during inspection.

The backend needs a securely configured `ExchangeRates__SnapshotUrl` reachable from its network and pointing to the web container's `/api/exchange-rates`; the web needs `API_INTERNAL_URL` pointing to the backend. Configure `AXPENSE_FX_CACHE_PATH` inside a persistent writable volume owned by the non-root web UID; test write, restart and retention. Ensure `PORT` matches the actual Next listener. Set `AXPENSE_GEO_HEADER` only if the trusted edge overwrites/removes client-provided values; otherwise leave it unset. Current backend forwarded-header options clear known proxies/networks, so review and explicitly restrict that trust boundary before accepting external forwarded headers; verify ingress, IP rate limits and HTTPS scheme without guessing proxy addresses.

Live contact email requires `RESEND_API_KEY`, `LEADS_EMAIL_TO`, and `LEADS_EMAIL_FROM` using a verified sender plus an authorized isolated recipient. `LEADS_WEBHOOK_URL` is optional. Never log secret values. Real delivery has not been tested.

The existing `scripts/update-existing-pricing.sql` is explicitly marked INCOMPLETE; do not run it for this release without a separate review and compatible data migration decision.
