# Local contact review

Run from the repository on the same drive as its existing node_modules. A cross-drive junction caused Next.js module resolution errors. Next.js may generate AGENTS.md and update next-env.d.ts.

Use a dedicated LocalDB database and a local-only JWT key. Set ConnectionStrings__Default to the isolated database and Jwt__Key, then run `dotnet run --project backend/src/Axpense.Api --no-launch-profile --urls http://127.0.0.1:63071`. The API automatically migrates and seeds its configured database; do not point this command at production.

Set NEXT_PUBLIC_API_URL and API_INTERNAL_URL to http://127.0.0.1:63071, NEXT_PUBLIC_ENABLE_GTM=false, and clear LEADS_WEBHOOK_URL, RESEND_API_KEY and LEADS_EMAIL_TO to avoid external notifications. Run `npm run dev -- -p 63073`.

The submission UUID is used as the lead primary key, preventing duplicate rows on retry without a schema migration. Notifications are attempted after initial persistence. On retry after a lost response, the result of a prior notification is unknown.
