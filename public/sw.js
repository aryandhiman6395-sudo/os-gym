/* GYM OS — SERVICE WORKER */

const CACHE_NAME = "gym-os-pwa-v2";

self.addEventListener("install", (event) => {

    event.waitUntil(self.skipWaiting());

});

self.addEventListener("activate", (event) => {

    event.waitUntil(
        Promise.all([
            caches.keys().then(keys =>
                Promise.all(
                    keys
                        .filter(key =>
                            key.startsWith("gym-os-pwa-") &&
                            key !== CACHE_NAME
                        )
                        .map(key => caches.delete(key))
                )
            ),
            self.clients.claim()
        ])
    );

});

self.addEventListener("fetch", (event) => {

    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) return;

    // Never cache private API responses
    if (url.pathname.startsWith("/api/")) return;

    if (request.mode === "navigate") {

        event.respondWith(

            fetch(request).catch(() =>

                new Response(
                    `<!DOCTYPE html>
                    <html>
                    <head>
                        <meta name="viewport"
                        content="width=device-width, initial-scale=1">
                        <title>GYM OS - Offline</title>
                    </head>
                    <body style="
                        margin:0;
                        min-height:100vh;
                        display:grid;
                        place-items:center;
                        font-family:Arial,sans-serif;
                        background:#eef6ff;
                        text-align:center;
                    ">
                        <div>
                            <h1>GYM OS</h1>
                            <h2>You're offline</h2>
                            <p>Please check your internet connection.</p>
                            <a href="/" style="color:#0865df">
                                Try Again
                            </a>
                        </div>
                    </body>
                    </html>`,
                    {
                        headers: {
                            "Content-Type": "text/html"
                        }
                    }
                )
            )
        );
    }
});