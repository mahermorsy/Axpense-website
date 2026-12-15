# GeoIP local gateway — review before deployment

DB-IP Country Lite is published monthly under CC BY 4.0 and requires attribution:
https://db-ip.com/db/lite.php. Its free download does not require an account or key.
The pricing interface displays “IP Geolocation by DB-IP” with a link. The maxmind
reader is MIT-licensed. The database is not committed to Git.

The gateway receives requests only from the configured Caddy route, verifies a
32+ character gateway token that Caddy overwrites, reads the single direct
client IP supplied by Caddy, and signs a country/timestamp using a separate key.
Next.js trusts only a valid signed value, not raw country or forwarding headers.
The signature expires after 30 seconds. Missing, invalid, private, unknown or
unavailable IP data and databases older than 45 days produce the international
default. IP/VPN location does not establish eligibility for payment.

compose.example.yml is a review template, not production configuration. Add web
to geo-web, pass it AXPENSE_GEO_SIGNING_KEY, and set gateway upstream to the
actual web service name. Route Caddy to geo-gateway:8090 and configure
header_up X-Axpense-Gateway-Token {$AXPENSE_GEO_GATEWAY_TOKEN} so it always
overwrites client input. Caddy must be the direct edge and must not trust
client-supplied forwarding headers. Review actual Caddy trusted_proxies.
Provide distinct cryptographically random 32+ character secrets to Caddy and the
gateway/web through protected environment or secrets, never through Git.

Use the Caddyfile.example fragment only after checking the actual site block.
Merge the Compose file with the actual frontend configuration; its web fragment
must retain every existing network and setting. Verify the resulting service
networks and aliases without printing the expanded environment. The gateway
must be reachable from Caddy on edge, while web and gateway share geo-web.
The gateway rejects unauthenticated connections. Caddy uses the gateway first and
falls back directly to the existing web container when it cannot establish a
connection to the gateway. The fallback strips client-supplied country and signed
headers, so the web returns unknown/international; it retries the gateway after
the passive failure window. Database unavailability also returns unknown. Requests
already in flight when a connection fails are not guaranteed to complete; do not
retry non-idempotent requests blindly. A failed or misconfigured web backend remains
a real error. Verify failover and recovery against the installed Caddy version and
actual Docker DNS/network before rollout.

The updater checks every 24 hours and downloads only when its database is not
from the current UTC month. Downloads are validated before atomic replacement;
a failed update leaves the existing database in place. A database older than
45 days is not used. Mount persistent geo-data; initialize its ownership so
the container's non-root node user can write it, while the gateway gets a
read-only mount. The updater needs outbound HTTPS; the gateway does not. The
template's private geo-web network must also contain the actual web service.
Avoid broad shared access to secrets; Docker peers with host/root privileges are
outside this protection boundary. Do not log visitor IPs or secret headers.

Before rollout verify actual network membership and Caddy config, spoofed headers
against the public edge, private service connectivity, Egypt and international
lookups, unknown-IP and stale/missing database fallback, persistent updates
after restart, and untrusted container direct access. Review that legacy
AXPENSE_GEO_HEADER is no longer used. The direct marketing API pricing endpoint
still accepts EGP and is not an eligibility control; subscription and payment
must independently validate market on the server.
