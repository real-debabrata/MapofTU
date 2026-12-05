/**
 * service-worker.js
 * ----------------------------------------------------------------------
 * Small offline cache: precache the app shell + data on install, then
 * serve NETWORK-FIRST with a cache fallback. Network-first (rather than
 * cache-first) means that when you update data/*.json or a script, visitors
 * get the new version on their next load while still working offline once
 * they've visited. Works as-is on GitHub Pages.
 * ----------------------------------------------------------------------
 */
const CACHE_NAME = 'tu-campus-map-v4'; // bumped: network-first strategy, scenery.js + boundary.geojson precached
const PRECACHE_URLS = [
  './',
  './index.html',
  './css/style.css',
  './css/dark.css',
  './css/responsive.css',
  './vendor/maplibre/maplibre-gl.css',
  './vendor/maplibre/maplibre-gl.js',
  './vendor/turf/turf.min.js',
  './vendor/fuse/fuse.min.js',
  './vendor/gsap/gsap.min.js',
  './vendor/fontawesome/css/all.min.css',
  './vendor/fontawesome/webfonts/fa-solid-900.woff2',
  './vendor/fontawesome/webfonts/fa-regular-400.woff2',
  './js/helpers.js',
  './js/dataLoader.js',
  './js/scenery.js',
  './js/map.js',
  './js/routing.js',
  './js/search.js',
  './js/filters.js',
  './js/ui.js',
  './js/app.js',
  './data/buildings.json',
  './data/rooms.json',
  './data/departments.json',
  './data/roads.geojson',
  './data/pathways.geojson',
  './data/landmarks.geojson',
  './data/parking.geojson',
  './data/waterbodies.geojson',
  './data/emergency.geojson',
  './data/boundary.geojson',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(
        // cache.addAll() is all-or-nothing: one failed request would abort
        // precaching every other file. Adding each independently means a
        // single miss doesn't cost the whole offline cache.
        PRECACHE_URLS.map((url) => cache.add(url).catch((err) => {
          console.warn('Precache failed for', url, err);
        }))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Only handle same-origin GET requests; let map tiles / fonts / CDN
  // scripts go straight to the network as usual.
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) {
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Only cache good responses (don't store 404s/500s over a good copy).
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
