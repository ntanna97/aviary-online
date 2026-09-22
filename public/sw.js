// Aviary service worker.
//
//  - App shell pages (/, /solo, /offline) are precached on install, along with
//    every /_next/static asset they reference, so solo play works offline even
//    if you've never opened /solo while online.
//  - /_next/static/* is content-hashed: cache-first.
//  - Pages and RSC payloads: network-first, falling back to cache, then /offline.
//  - Google Fonts: stale-while-revalidate so the type survives offline.
//  - Everything else cross-origin (Supabase API, realtime) is never touched.
//
// Bump VERSION to force old caches out.
const VERSION = "v1";
const SHELL = `aviary-shell-${VERSION}`;
const RUNTIME = `aviary-runtime-${VERSION}`;
const SHELL_PAGES = ["/", "/solo", "/offline"];
const SHELL_FILES = [
  "/manifest.webmanifest",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
const RUNTIME_MAX = 120;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await cache.addAll(SHELL_FILES).catch(() => {});
    for (const page of SHELL_PAGES) {
      try {
        const res = await fetch(page, { cache: "no-cache" });
        if (!res.ok) continue;
        await cache.put(page, res.clone());
        const html = await res.text();
        const assets = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]);
        await Promise.all([...new Set(assets)].map((a) => cache.add(a).catch(() => {})));
      } catch {}
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL, RUNTIME]);
    for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    if (FONT_HOSTS.includes(url.hostname)) event.respondWith(staleWhileRevalidate(req));
    return;
  }
  if (url.pathname === "/sw.js") return;
  if (url.pathname.startsWith("/_next/static/")) { event.respondWith(cacheFirst(req)); return; }
  if (req.mode === "navigate") { event.respondWith(networkFirst(req, true)); return; }
  if (url.searchParams.has("_rsc") || req.headers.get("RSC")) { event.respondWith(networkFirst(req, false)); return; }
  event.respondWith(staleWhileRevalidate(req));
});

async function match(req, opts) {
  return (await caches.match(req, opts)) || null;
}

async function put(req, res) {
  if (!res || !res.ok || res.type === "opaqueredirect") return;
  const cache = await caches.open(RUNTIME);
  await cache.put(req, res);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - RUNTIME_MAX; i++) await cache.delete(keys[i]);
}

async function cacheFirst(req) {
  const hit = await match(req);
  if (hit) return hit;
  const res = await fetch(req);
  put(req, res.clone());
  return res;
}

async function networkFirst(req, isPage) {
  try {
    const res = await fetch(req);
    if (res.ok) put(req, res.clone());
    return res;
  } catch {
    const url = new URL(req.url);
    const hit = (await match(req)) || (await match(url.pathname, { ignoreSearch: true }));
    if (hit) return hit;
    if (isPage) {
      const offline = await match("/offline");
      if (offline) return offline;
    }
    return new Response("offline", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

async function staleWhileRevalidate(req) {
  const hit = await match(req);
  const refresh = fetch(req).then((res) => { put(req, res.clone()); return res; }).catch(() => null);
  return hit || (await refresh) || new Response("", { status: 504 });
}
