# Pass NEXT_PUBLIC_BOOK_DEMO_URL as a build argument on the server

`NEXT_PUBLIC_*` values are baked into the JS **at build time**. Setting the value in the container's
runtime `environment:` has no effect; it must be a **build arg** of the web image.

Value: `https://app.axpense.net/register`

The frontend compose file on the server (`/root/axpense-website/docker-compose.frontend.yml`) is not in
the repo, so the change below has to be made there by hand. The repo `Dockerfile` already declares
`ARG NEXT_PUBLIC_BOOK_DEMO_URL="https://app.axpense.net/register"` (and passes it to `ENV`) as a safety net:
even without the compose change, the next build from this commit uses the right link. The explicit
build arg makes it visible and lets you change it later without a code change.

## 1. Inspect (read-only)

```bash
cd /root/axpense-website
F=docker-compose.frontend.yml
ls -l "$F"
# service names + their build sections (no environment values printed)
docker compose -f "$F" config --services
docker compose -f "$F" config --format json | jq '.services | map_values({build: .build, image: .image})'
# how the deploy script builds the frontend (compose build? docker build --build-arg?)
grep -nE 'compose|docker build|build-arg|frontend' /usr/local/sbin/deploy-axpense-website
# is the variable already defined anywhere (shows names only, not other values)
grep -n 'BOOK_DEMO' "$F" .env 2>/dev/null
```

If the deploy script uses `docker build` directly (not `docker compose build`), add
`--build-arg NEXT_PUBLIC_BOOK_DEMO_URL=https://app.axpense.net/register` to that command instead of step 3.

## 2. Backup

```bash
cp -a /root/axpense-website/docker-compose.frontend.yml \
      /root/axpense-website/docker-compose.frontend.yml.bak-$(date +%Y%m%d-%H%M%S)
```

## 3. Change (under the web service's `build:`)

```yaml
services:
  web:                      # use the real service name from step 1
    build:
      context: .            # keep existing values
      dockerfile: Dockerfile
      args:
        NEXT_PUBLIC_BOOK_DEMO_URL: ${BOOK_DEMO_URL:-https://app.axpense.net/register}
        # keep any args that are already here (NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SITE_URL, ...)
```

If `build:` is a plain string (`build: .`), convert it to the mapping form above with `context: .`.

Check the result without building:

```bash
docker compose -f docker-compose.frontend.yml config --format json \
  | jq '.services[].build.args // empty | {NEXT_PUBLIC_BOOK_DEMO_URL}'
# expected: "https://app.axpense.net/register"
```

## 4. Verify after the next deploy (read-only)

```bash
docker exec axpense-website-web-1 sh -c 'grep -rl "app.axpense.net/register" .next/static .next/server | head -3'
curl -s https://axpense.net/ | grep -o 'href="https://app.axpense.net/register"[^>]*header_book_demo' | head -1
curl -sI https://axpense.net/demo | grep -i '^location'   # → https://app.axpense.net/register
```

Browser check: header "Book a Demo" (EN/AR, desktop and mobile menu) opens the registration page (app.axpense.net/register);
"Contact Us" still scrolls to the contact section on the home page.

## Rollback

To send Book a Demo back to the contact section: set the arg literally to an empty string
(`NEXT_PUBLIC_BOOK_DEMO_URL: ""`, not `${BOOK_DEMO_URL:-...}`, because `:-` replaces an empty value with
the default), then redeploy. The site then falls back to `/#contact-us`.
To undo the compose edit itself, restore the backup from step 2.
