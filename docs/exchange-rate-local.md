# Exchange rate local preview

The website requests USD rates through `/api/exchange-rates` from ExchangeRate-API Open Access, displays provider attribution, and caches the latest accepted snapshot in a local JSON file. Set `AXPENSE_FX_CACHE_PATH` to a writable persistent location; the default is ~/.axpense/exchange-rates/usd.json. Docker Compose mounts a named volume at /var/lib/axpense-fx and configures this path there. A custom path must be writable and mounted to durable storage; multiple replicas require a shared store. `AXPENSE_FX_URL` is intended for an isolated local test provider. No production settings have been changed.

For local verification start the website with a reachable provider and a dedicated cache path, then open `/pricing`. If an update fails the endpoint keeps the previously saved snapshot and the calculator labels it as potentially outdated. Without a saved valid rate, non-USD conversions are unavailable. The Egypt price is 600 EGP per vehicle annually and independent of the FX rate; international conversions use 55 USD annually per vehicle.

The calculator and admin pricing preview request annual quotes from the API. The API reads the same USD snapshot via `ExchangeRates__SnapshotUrl` (Compose: `http://web:3000/api/exchange-rates`). Legacy stored tier settings are retained separately and do not affect annual quotes. Egypt is a fixed 600 EGP per vehicle per year; other markets use 55 USD converted with the shared snapshot.


Market detection reads a country header only when AXPENSE_GEO_HEADER is explicitly set to cf-ipcountry or x-vercel-ip-country. Set it only when the trusted proxy removes client-supplied copies and supplies verified country data. Without that setup the market is unknown and the visitor chooses. Do not enable it based on an assumed deployment topology.


The endpoint checks the saved snapshot on demand. Until `nextUpdateAt` (or 24 hours after `updatedAt` if absent), requests use the saved snapshot without contacting the provider. After it expires, the next request triggers a single in-process refresh; concurrent requests share that refresh. On failure, the last valid snapshot is retained and marked stale, or conversions are unavailable if none exists. Retries are limited to once per 60 seconds per Node process after failure. This is request-driven, not a background timer. Restarting a process resets the in-memory retry delay; multiple replicas can each issue a refresh and require shared storage plus coordination for a cluster-wide single refresh.

`AXPENSE_FX_CACHE_PATH` must point inside persistent writable storage mounted to the web container. Compose mounts `fxdata` at `/var/lib/axpense-fx`; changing the configured path requires a corresponding persistent mount. `AXPENSE_FX_URL` is for isolated provider tests. Verify provider access and the web-to-API network at deployment; no production configuration has been changed.
