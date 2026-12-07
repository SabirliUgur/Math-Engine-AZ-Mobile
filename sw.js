/**
 * Service Worker for Math-Engine-AZ Mobile v1.9.3
 * Network-First with Cache Fallback strategy for web fallback compatibility.
 */

const CACHE_NAME = 'math-engine-az-mobile-v1.9.3-i18n9';

const PRECACHE_ASSETS = [
    './',
    './index.html',
    './index.html?v=1.9.3',
    './manifest.json',
    './style.css',
    './style.css?v=1.9.3',
    './app.js',
    './app.js?v=1.9.3',
    './js/theme-boot.js?v=1.9.3',
    './js/math-core.js',
    './js/math-core.js?v=1.9.3',
    './js/math-editor.js',
    './js/math-editor.js?v=1.9.3',
    './js/visual-charts.js',
    './js/visual-charts.js?v=1.9.3',
    './js/i18n.js',
    './js/i18n.js?v=1.9.3',
    './js/ui-strings.js?v=1.9.3',
    './js/step-solver.js',
    './js/step-solver.js?v=1.9.3',
    './js/guide-bot.js',
    './js/guide-bot.js?v=1.9.3',
    './js/formula-hub.js',
    './js/formula-hub.js?v=1.9.3',
    './icon-192.png',
    './icon-512.png'
];

// Install: precache static assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return Promise.allSettled(
                PRECACHE_ASSETS.map((url) =>
                    cache.add(url).catch((err) => {
                        console.warn(`[SW] Precache failed for ${url}:`, err);
                    })
                )
            );
        }).then(() => self.skipWaiting())
    );
});

// Activate: clean up old cache versions
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((name) => {
                    if (name !== CACHE_NAME) {
                        return caches.delete(name);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// Fetch: Network-First with Cache Fallback for GET requests
self.addEventListener('fetch', (event) => {
    // Only handle GET requests
    if (event.request.method !== 'GET') return;

    const url = new URL(event.request.url);

    // Bypass browser-extension and unsupported schemes
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

    event.respondWith(
        fetch(event.request)
            .then((networkResponse) => {
                // If response is valid, update the cache
                if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
                    const responseToCache = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseToCache);
                    });
                }
                return networkResponse;
            })
            .catch(() => {
                // Network failed: fallback to cache
                return caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
                    if (cachedResponse) {
                        return cachedResponse;
                    }
                    // For HTML navigations, fallback to cached index.html
                    if (event.request.mode === 'navigate') {
                        return caches.match('./index.html') || caches.match('./');
                    }
                    return new Response('Şəbəkə bağlantısı yoxdur (Offline)', {
                        status: 503,
                        statusText: 'Service Unavailable',
                        headers: new Headers({ 'Content-Type': 'text/plain; charset=utf-8' })
                    });
                });
            })
    );
});
