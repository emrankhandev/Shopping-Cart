import { defineConfig } from "vite"
import { createHash } from "node:crypto"
import { createServiceWorker, PRECACHE_STATIC } from "./scripts/sw-template.js"

const FIREBASE_SDK_URLS = [
    "https://www.gstatic.com/firebasejs/10.13.1/firebase-app.js",
    "https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js",
    "https://www.gstatic.com/firebasejs/10.13.1/firebase-database.js",
]

function offlineServiceWorker() {
    return {
        name: "offline-service-worker",
        apply: "build",
        generateBundle(_options, bundle) {
            const assets = Object.keys(bundle)
                .filter((file) => file !== "sw.js" && !file.endsWith(".map"))
                .sort()
            const version = createHash("sha1").update(assets.join("|")).digest("hex").slice(0, 8)
            const precacheUrls = [
                ...PRECACHE_STATIC,
                ...assets.map((file) => "/" + file),
                ...FIREBASE_SDK_URLS,
            ]
            this.emitFile({
                type: "asset",
                fileName: "sw.js",
                source: createServiceWorker(precacheUrls, version),
            })
        },
    }
}

export default defineConfig({
    plugins: [
        offlineServiceWorker(),
    ],
})
