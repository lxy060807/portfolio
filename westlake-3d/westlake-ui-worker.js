/* This cache is limited to locally hosted interface artwork and fonts. */
const cacheName = 'westlake-ui-v3';
const scope = new URL(self.registration.scope);
const interfaceAsset = /^(?:fonts\/(?:noto-sans-sc|noto-serif-sc|inter)\.woff2|westlake-icon-(?:192|512)\.png|westlake-v[23](?:-[a-f0-9]+)?\.css)$/;

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('westlake-ui-') && key !== cacheName).map(key => caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)
    || !interfaceAsset.test(url.pathname.slice(scope.pathname.length))) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    const cached = await cache.match(event.request);
    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      return response;
    } catch (error) {
      if (cached) return cached;
      throw error;
    }
  }));
});
