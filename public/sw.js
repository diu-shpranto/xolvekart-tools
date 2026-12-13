/* CodeByXolve service worker — app shell / static assets ONLY.
 *
 * Privacy rule: /api/* is NEVER intercepted or cached, so mail bodies,
 * verification codes and tokens can never land in Cache Storage.
 * Only the HTML shell, hashed /_next/static assets, icons and the
 * manifest are cached. Bump VERSION to invalidate everything.
 */
const VERSION = "xolvemail-v1";
const SHELL_CACHE = `${VERSION}-shell`;
const STATIC_CACHE = `${VERSION}-static`;

const PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      // Best-effort: one failed precache entry must not block install.
      .then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== STATIC_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isCacheable(response) {
  return (
    response &&
    response.ok &&
    response.type === "basic" &&
    !response.headers.has("set-cookie")
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // NEVER touch API traffic: mail/code data stays network-only.
  if (url.pathname.startsWith("/api/")) return;
  // RSC payloads: network-only, avoid serving a stale shell state.
  if (url.searchParams.has("_rsc")) return;

  // Navigations: network-first, fall back to the cached page, then "/".
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (isCacheable(response)) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(SHELL_CACHE);
          return (await cache.match(request)) || (await cache.match("/")) || Response.error();
        }),
    );
    return;
  }

  // Hashed build assets: cache-first (immutable filenames).
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (isCacheable(response)) cache.put(request, response.clone());
        return response;
      }),
    );
    return;
  }

  // Icons / manifest / other static files: stale-while-revalidate.
  if (/\.(?:png|jpg|jpeg|svg|ico|webmanifest|woff2?)$/.test(url.pathname)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(request);
        const network = fetch(request)
          .then((response) => {
            if (isCacheable(response)) cache.put(request, response.clone());
            return response;
          })
          .catch(() => hit);
        return hit || network;
      }),
    );
  }
  // Everything else: default network handling, nothing cached.
});
