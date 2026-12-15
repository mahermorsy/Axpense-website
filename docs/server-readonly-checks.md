# Server read-only checks (prepared 15 Dec 2026)

Everything here only **reads**. Nothing restarts, builds, writes, or migrates. Run on the server as root (or with sudo).

Before you share any output, confirm it has no secrets: no passwords, tokens, or keys. The commands are written so they should print none.

The names below come from the repo: `axpense-marketing-db`, `axpense-marketing-api`, and `axpense-website-web-1` from `Caddyfile.example`. If step 0 shows different names, use those.

## 0. What is running

```sh
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.CreatedAt}}'
```

## 1. Running frontend and backend versions

```sh
# Source checkouts used by the deploy, if they exist (commit, date, local edits).
for d in /root/axpense-website /root/axpense-website/backend; do
  [ -d "$d/.git" ] && echo "== $d" && git -C "$d" log -1 --format='%H %cd %s' && git -C "$d" status --short | head -20
done

# When each container and its image were created (compare with the commit time; expected 7cd0e6a or later).
for c in axpense-website-web-1 axpense-marketing-api; do
  echo "== $c"; docker inspect --format 'image={{.Config.Image}} imageId={{.Image}} started={{.State.StartedAt}}' "$c"
  docker image inspect --format 'imageCreated={{.Created}} revision={{index .Config.Labels "org.opencontainers.image.revision"}}' "$(docker inspect --format '{{.Image}}' "$c")"
done

# Frontend build ID, plus whether it contains the latest fixes. "header_book_demo" exists only after these local fixes.
docker exec axpense-website-web-1 sh -c 'cat .next/BUILD_ID; echo; if grep -rqs "header_book_demo" .next; then echo "15-Dec fixes: deployed"; else echo "15-Dec fixes: not deployed"; fi'

# What "deploy <SHA>" from CI runs. Print only the lines that touch git, docker or migrations, not the whole script.
grep -n 'command=' /root/.ssh/authorized_keys | sed -E 's/(ssh-[a-z0-9-]+|ecdsa-[a-z0-9-]+) [A-Za-z0-9+\/=]+/\1 <key>/'
grep -nE 'git|docker|compose|backend|api|migrat|build|up |pull|cd ' /usr/local/sbin/deploy-axpense-website
```

## 2. FleetSize column and migration history (no customer data)

The password is expanded **inside** the DB container from its own environment. It is never typed or printed.

```sh
docker exec axpense-marketing-db bash -c 'SQLCMDPASSWORD="$MSSQL_SA_PASSWORD" /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -C -d AxpenseMarketing -W -s "|" -Q "
SET NOCOUNT ON;
SELECT MigrationId, ProductVersion FROM dbo.__EFMigrationsHistory ORDER BY MigrationId;
SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH, IS_NULLABLE
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE (TABLE_NAME = N'"'"'Leads'"'"' AND COLUMN_NAME = N'"'"'FleetSize'"'"')
     OR (TABLE_NAME = N'"'"'BlogPosts'"'"' AND COLUMN_NAME IN (N'"'"'Content'"'"', N'"'"'CoverImageUrl'"'"', N'"'"'Tags'"'"'));
SELECT CASE WHEN OBJECT_ID(N'"'"'dbo.MediaFiles'"'"') IS NULL THEN '"'"'MediaFiles: missing'"'"' ELSE '"'"'MediaFiles: exists'"'"' END AS MediaFiles;
SELECT COUNT(*) AS leads_total FROM dbo.Leads;"'
```

Expected result:

- **Migration rows:** three — `20261001073709_InitialCreate`, `20261209082359_BlogMarkdownAndMedia` and `20261214144834_AddLeadFleetSize`.
- **Columns:** `FleetSize` is `nvarchar(20)`.
- **If `AddLeadFleetSize` is missing:** the running backend is older than the contact form, because the form now sends `fleetSize` and the new backend requires it.

## 3. CORS for both domains (no secrets)

```sh
# Only the CORS variables of the API container.
docker exec axpense-marketing-api printenv | grep -E '^Cors__' || echo "no Cors__ env"
docker exec axpense-marketing-api grep -A2 '"Cors"' /app/appsettings.json

# Live preflight, as the browser does it. OPTIONS only: no login, no data.
for o in https://axpense.net https://www.axpense.net; do
  echo "== Origin $o"
  curl -s -o /dev/null -D - -X OPTIONS https://api.axpense.net/api/auth/login \
    -H "Origin: $o" -H 'Access-Control-Request-Method: POST' -H 'Access-Control-Request-Headers: content-type' \
    | grep -iE '^(HTTP|access-control-allow-origin)'
done

# Does www redirect to the apex? Before the fix this returns 200; after it, 308 with location https://axpense.net/pricing.
curl -sI https://www.axpense.net/pricing | grep -iE '^(HTTP|location)'
```

## 4. GeoIP status and configuration

```sh
docker ps -a --format '{{.Names}}\t{{.Image}}\t{{.Status}}' | grep -iE 'geo|caddy' || echo "no geo/caddy containers"

# Does Caddy route through the gateway? Show only the relevant lines, never the token value.
for f in /etc/caddy/Caddyfile $(docker ps --format '{{.Names}}' | grep -i caddy | head -1 | xargs -r -I{} echo docker:{}); do
  case "$f" in
    docker:*) docker exec "${f#docker:}" sh -c 'grep -nE "geo|reverse_proxy|X-Axpense" /etc/caddy/Caddyfile' 2>/dev/null ;;
    *) [ -f "$f" ] && grep -nE 'geo|reverse_proxy|X-Axpense' "$f" ;;
  esac
done | sed -E 's/(Token )[^ ]+$/\1<hidden>/'

# Is the signing key set in web? Prints only set or missing.
docker exec axpense-website-web-1 sh -c 'k="$AXPENSE_GEO_SIGNING_KEY"; [ ${#k} -ge 32 ] && echo "geo signing key: set" || echo "geo signing key: missing"; echo "AXPENSE_GEO_HEADER=${AXPENSE_GEO_HEADER:-unset}"'

# Database age inside the gateway, if it exists.
docker exec "$(docker ps --format '{{.Names}}' | grep -i 'geo-gateway' | head -1)" sh -c 'ls -la --time-style=long-iso /var/lib/axpense-geo/' 2>/dev/null || echo "no geo-gateway container"
```

Final check, from a normal browser (not from the server). Open `https://axpense.net/api/market`:

- `{"market":"unknown"}` means GeoIP is not working.
- From inside Egypt, it should return `egypt`.
