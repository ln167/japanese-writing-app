const cachePrefix = 'kana-trail:' + self.registration.scope + ':'
const cacheName = cachePrefix + cacheVersion
const scopeUrl = new URL(self.registration.scope)
const entry = new URL('index.html', scopeUrl)
const assetsPath = new URL('assets/', scopeUrl).pathname
const assetUrls = new Set(files.map((file) => new URL(file, self.registration.scope).href))

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll([...assetUrls].map((url) => new Request(url, { cache: 'reload' }))))
    .catch(async (error) => {
      await caches.delete(cacheName)
      throw error
    })
    .then(() => self.skipWaiting()))
})

async function previousCaches() {
  const keys = await caches.keys()
  return keys.filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
}

self.addEventListener('activate', (event) => {
  // Keep the old active and waiting releases' assets during migration.
  event.waitUntil(previousCaches().then((keys) => Promise.all(keys
    .slice(0, -2)
    .map((key) => caches.delete(key))))
    .then(() => self.clients.claim()))
})

async function loadApp(request) {
  const online = await fetch(request, { cache: 'no-cache' }).catch(() => undefined)
  if (online?.ok) return online
  return (await caches.match(entry.href, { cacheName })) ?? online ?? Response.error()
}

async function loadAsset(request) {
  const cacheNames = assetUrls.has(request.url) ? [cacheName] : (await previousCaches()).reverse()
  for (const name of cacheNames) {
    const cached = await caches.match(request, { cacheName: name })
    if (cached) return cached
  }
  return fetch(request)
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const requestUrl = new URL(event.request.url)
  const isApp = event.request.mode === 'navigate' &&
    requestUrl.origin === scopeUrl.origin &&
    (requestUrl.pathname === entry.pathname || requestUrl.pathname === scopeUrl.pathname)
  if (isApp) {
    event.respondWith(loadApp(event.request))
    return
  }
  if (assetUrls.has(requestUrl.href) ||
      (requestUrl.origin === scopeUrl.origin && requestUrl.pathname.startsWith(assetsPath))) {
    event.respondWith(loadAsset(event.request))
  }
})
