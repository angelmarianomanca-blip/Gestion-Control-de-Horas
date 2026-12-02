/* SIGCH v1.0 — Service Worker propio (RF-W2)
 * Cachea app shell y estáticos; GET /api/tablero usa network-first con respaldo;
 * nunca cachea otras respuestas de la API ni PDFs. Si no hay red ni caché, muestra /offline.
 */

const CACHE_SHELL = 'sigch-shell-v1';
const CACHE_TABLERO = 'sigch-tablero-v1';
const SHELL_URLS = ['/offline', '/icons/icon-192.png', '/icons/icon-512.png', '/hero-bg.jpg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_SHELL).then((cache) => cache.addAll(SHELL_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_SHELL && k !== CACHE_TABLERO)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Nunca cachear PDFs ni otras APIs fuera de /api/tablero
  if (url.pathname.startsWith('/api/')) {
    if (url.pathname === '/api/tablero') {
      event.respondWith(
        fetch(req)
          .then((res) => {
            if (res.ok) {
              const clone = res.clone();
              caches.open(CACHE_TABLERO).then((c) => c.put(req, clone)).catch(() => {});
            }
            return res;
          })
          .catch(() => caches.match(req))
      );
    }
    return;
  }

  // Navegación HTML: network-first con fallback a caché o /offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_SHELL).then((c) => c.put(req, clone)).catch(() => {});
          return res;
        })
        .catch(async () => (await caches.match(req)) || (await caches.match('/offline')))
    );
    return;
  }

  // Estáticos propios (icons, css, js): stale-while-revalidate
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/hero-bg.jpg'
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetched = fetch(req)
          .then((res) => {
            if (res.ok) {
              const clone = res.clone();
              caches.open(CACHE_SHELL).then((c) => c.put(req, clone)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || fetched;
      })
    );
  }
});
