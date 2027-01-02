const RENDER_URL = "https://os-gym.onrender.com";

export default {

    async fetch(request, env) {

        const url = new URL(request.url);

        // SERVER HEALTH CHECK

        if (url.pathname === "/health") {

            if (request.method !== "GET") {
                return new Response("Method not allowed", {
                    status: 405
                });
            }

            let ready = false;

            try {

                const response = await fetch(
                    RENDER_URL + "/api/config",
                    {
                        redirect: "manual",
                        signal: AbortSignal.timeout(20000)
                    }
                );

                if (response.ok) {

                    const data = await response.json();

                    ready =
                        typeof data.apiKey === "string" &&
                        data.apiKey.length > 0;

                }

            } catch (error) {

                console.error("Render connection:", error.message);

            }

            return Response.json(
                { ready },
                {
                    status: ready ? 200 : 503,
                    headers: {
                        "Cache-Control": "no-store"
                    }
                }
            );

        }

        // LOADING SCREEN

        if (
            url.pathname === "/" ||
            url.pathname === "/index.html"
        ) {

           /* GYM OS — AUTOMATIC DEVICE DETECTION */

if (url.pathname === "/" || url.pathname === "/index.html") {

    const userAgent =
        request.headers.get("User-Agent") || "";

    const mobileHint =
        request.headers.get("Sec-CH-UA-Mobile");

    const isMobile =
        /Android.*Mobile|iPhone|iPod|Windows Phone/i.test(userAgent) ||
        mobileHint === "?1";

    if (!isMobile) {

        return new Response(null, {
            status: 302,
            headers: {
                "Location": url.origin + "/desktop.html",
                "Cache-Control": "no-store",
                "Vary": "User-Agent, Sec-CH-UA-Mobile"
            }
        });

    }

    const response = await env.ASSETS.fetch(request);

    const headers = new Headers(response.headers);

    headers.set("Cache-Control", "no-store");
    headers.set("Vary", "User-Agent, Sec-CH-UA-Mobile");

    return new Response(response.body, {
        status: response.status,
        headers
    });

}
        }

        // HOME SCREEN MANIFEST

        if (url.pathname === "/manifest.webmanifest") {

            return Response.json({
                id: "/",
                name: "GYM OS",
                short_name: "GYMOS",
                start_url: "/",
                scope: "/",
                display: "standalone",
                background_color: "#096bc4",
theme_color: "#096bc4"
            });

        }

        // RENDER REVERSE PROXY

        try {

            const target = new URL(RENDER_URL);

            target.pathname =
                url.pathname === "/app"
                    ? "/"
                    : url.pathname;

            target.search = url.search;

            const headers = new Headers(request.headers);

            headers.delete("host");

            const response = await fetch(target.toString(), {
                method: request.method,
                headers,
                body:
                    request.method === "GET" ||
                    request.method === "HEAD"
                        ? undefined
                        : request.body,
                redirect: "manual",
                cf: {
                    cacheEverything: false,
                    cacheTtl: 0
                }
            });

            const responseHeaders =
                new Headers(response.headers);

            responseHeaders.set(
                "Cache-Control",
                "no-store"
            );

            // KEEP INTERNAL REDIRECTS ON CLOUDFLARE

            const location =
                responseHeaders.get("Location");

            if (location) {

                const destination =
                    new URL(location, target);

                if (destination.origin === RENDER_URL) {

                    responseHeaders.set(
                        "Location",
                        url.origin +
                        (destination.pathname === "/"
                            ? "/app"
                            : destination.pathname) +
                        destination.search +
                        destination.hash
                    );

                }

            }

            return new Response(response.body, {
                status: response.status,
                statusText: response.statusText,
                headers: responseHeaders
            });

        } catch (error) {

            console.error("Proxy error:", error.message);

            return new Response(
                "GYM OS server temporarily unavailable.",
                {
                    status: 503,
                    headers: {
                        "Cache-Control": "no-store"
                    }
                }
            );

        }

    }

};