import type { NextFetchEvent, NextRequest } from "next/server";

import { describeHit, sendHit } from "@/lib/agent/hits";

// Counts requests to the agent surface (API, Markdown twins, llms.txt, catalogs)
// as `api_hit` events in PostHog. The proxy runs before the cache, so cached
// static responses are counted too. It never changes the response, and the
// event is sent after it with waitUntil, so the caller does not wait.
export function proxy(request: NextRequest, event: NextFetchEvent) {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    // Production (Vercel) only, like the server error logs.
    if (!key || !process.env.VERCEL_ENV || request.method !== "GET") return;
    // The site's own fetches (the human/agent view, the Developers page) come
    // from a browser on this origin and are already covered by the browser
    // analytics, after consent. curl and agents send no Sec-Fetch-Site.
    if (request.headers.get("sec-fetch-site") === "same-origin") return;

    const hit = describeHit(
        request.nextUrl.pathname,
        request.headers,
        process.env.API_HIT_SALT,
        process.env.VERCEL_ENV
    );
    event.waitUntil(sendHit(key, hit));
}

// Matcher values must be literals: Next reads them at build time.
export const config = {
    matcher: [
        "/api/v1/:path*",
        "/(.*\\.md)",
        "/llms.txt",
        "/llms-full.txt",
        "/openapi.json",
        "/.well-known/:path*",
        // Page URLs asked for as Markdown (rewritten to their twin in next.config.ts).
        {
            source: "/",
            has: [
                { type: "header", key: "accept", value: ".*text/markdown.*" },
            ],
        },
        {
            source: "/:page(privacy|developers|resume|activity)",
            has: [
                { type: "header", key: "accept", value: ".*text/markdown.*" },
            ],
        },
    ],
};
