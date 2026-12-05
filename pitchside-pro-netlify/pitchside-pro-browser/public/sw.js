const CACHE_NAME = 'pitchside-pro-v5';
const APP_SHELL = [self.registration.scope, new URL('manifest.webmanifest', self.registration.scope).toString()];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  const isPageNavigation = event.request.mode === 'navigate';
  const networkResponse = fetch(event.request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
    }
    return response;
  });
  event.respondWith(isPageNavigation
    ? networkResponse.catch(() => caches.match(event.request).then(cached => cached || caches.match(self.registration.scope)))
    : caches.match(event.request).then(cached => cached || networkResponse.catch(() => caches.match(self.registration.scope))));
});

