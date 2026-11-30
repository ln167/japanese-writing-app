const cachePrefix = 'kana-trail:' + self.registration.scope + ':'
const cacheName = cachePrefix + cacheVersion
const scopeUrl = new URL(self.registration.scope)
const entry = new URL('index.html', scopeUrl)
const assetUrls = new Set(files.map((file) => new URL(file, self.registration.scope).href))

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll([...assetUrls].map((url) => new Request(url, { cache: 'reload' })))))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
    .map((key) => caches.delete(key))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const requestUrl = new URL(event.request.url)
  const isApp = event.request.mode === 'navigate' &&
    requestUrl.origin === scopeUrl.origin &&
    (requestUrl.pathname === entry.pathname || requestUrl.pathname === scopeUrl.pathname)
  const url = isApp ? entry.href : event.request.url
  if (!assetUrls.has(url)) return
  event.respondWith(caches.open(cacheName).then(async (cache) =>
    (await cache.match(url)) ?? fetch(event.request)))
})
