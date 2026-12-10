export const PRECACHE_STATIC = [
    "/index.html",
    "/site.webmanifest",
    "/android-chrome-192x192.png",
    "/android-chrome-512x512.png",
    "/apple-touch-icon.png",
    "/favicon-16x16.png",
    "/favicon-32x32.png",
    "/favicon.ico",
]

export function createServiceWorker(precacheUrls, version) {
    return `const CACHE_NAME = "shopping-cart-${version}"
const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 4)}

const FIREBASE_SDK_ORIGIN = "https://www.gstatic.com"
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"]

self.addEventListener("install", (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME)
        await Promise.all(
            PRECACHE_URLS.map((url) =>
                cache.add(new Request(url, { cache: "reload" })).catch(() => {})
            )
        )
        await self.skipWaiting()
    })())
})

self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys()
        await Promise.all(
            keys
                .filter((key) => key !== CACHE_NAME && key.startsWith("shopping-cart-"))
                .map((key) => caches.delete(key))
        )
        await self.clients.claim()
    })())
})

self.addEventListener("fetch", (event) => {
    const request = event.request
    if (request.method !== "GET") return

    if (request.mode === "navigate") {
        event.respondWith(
            caches.match("/index.html").then((cached) => cached || fetch(request))
        )
        return
    }

    const url = new URL(request.url)
    const isSameOrigin = url.origin === self.location.origin
    const isFirebaseSdk = url.origin === FIREBASE_SDK_ORIGIN && url.pathname.startsWith("/firebasejs/")
    const isFont = FONT_HOSTS.includes(url.hostname)

    if (isSameOrigin || isFirebaseSdk) {
        event.respondWith(cacheFirst(request))
        return
    }

    if (isFont) {
        event.respondWith(staleWhileRevalidate(request))
    }
})

async function cacheFirst(request) {
    const cached = await caches.match(request)
    if (cached) return cached

    try {
        const response = await fetch(request)
        if (response && (response.ok || response.type === "opaque")) {
            const cache = await caches.open(CACHE_NAME)
            await cache.put(request, response.clone())
        }
        return response
    } catch (error) {
        return Response.error()
    }
}

async function staleWhileRevalidate(request) {
    const cache = await caches.open(CACHE_NAME)
    const cached = await cache.match(request)
    const network = fetch(request)
        .then(async (response) => {
            if (response && (response.ok || response.type === "opaque")) {
                await cache.put(request, response.clone())
            }
            return response
        })
        .catch(() => null)

    return cached || (await network) || Response.error()
}
`
}
