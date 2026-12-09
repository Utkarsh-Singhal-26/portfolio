import { createHmac } from "node:crypto";

// Server-side record of who reads the agent surface: the JSON API, the Markdown
// twins, llms.txt and the catalogs. Those requests come from curl, scripts and
// AI agents, which never run the browser analytics, and most of them are
// answered from the cache, so only the proxy sees them.
//
// No personal data leaves the server: the IP address is never sent. It only
// goes into `visitor`, an HMAC keyed with a secret salt and the UTC date, so
// one caller counts once per day, the value cannot be reversed without the
// salt, and it cannot be linked across days.

/** Who made the request, judged by the user agent. */
export type ApiClient = "cli" | "ai" | "bot" | "script" | "browser" | "unknown";

export type ApiHit = {
    path: string;
    format: "json" | "markdown" | "text";
    client: ApiClient;
    user_agent: string;
    country?: string;
    region?: string;
    city?: string;
    /** Daily-rotating salted hash of IP + user agent; absent without a salt. */
    visitor?: string;
    environment: string;
};

const AI =
    /GPTBot|ChatGPT|OAI-SearchBot|Claude|anthropic|Perplexity|Google-Extended|Gemini|Bytespider|CCBot|meta-externalagent|cohere|Mistral|DuckAssist|YouBot|Amazonbot|Applebot-Extended/i;
const CLI = /^(curl|wget|httpie|xh|aria2)\b/i;
const SCRIPT =
    /python|node|undici|axios|go-http|java\/|okhttp|ruby|php|deno|bun\/|postman|insomnia|libwww|httpx|aiohttp|got\b|reqwest/i;
const BOT = /bot|crawl|spider|slurp|preview|monitor/i;

export function classify(ua: string): ApiClient {
    if (!ua) return "unknown";
    if (AI.test(ua)) return "ai";
    if (CLI.test(ua)) return "cli";
    if (BOT.test(ua)) return "bot";
    if (SCRIPT.test(ua)) return "script";
    if (ua.startsWith("Mozilla/")) return "browser";
    return "unknown";
}

function format(path: string, accept: string): ApiHit["format"] {
    if (path.endsWith(".md") || accept.includes("text/markdown"))
        return "markdown";
    if (path.endsWith(".txt")) return "text";
    return "json";
}

/** HMAC of IP + user agent, keyed with the salt and today's UTC date. */
export function visitorId(
    salt: string,
    ip: string,
    ua: string,
    now = new Date()
): string {
    const day = now.toISOString().slice(0, 10);
    return createHmac("sha256", `${salt}:${day}`)
        .update(`${ip}\n${ua}`)
        .digest("hex")
        .slice(0, 16);
}

function header(headers: Headers, key: string): string | undefined {
    const value = headers.get(key);
    if (!value) return undefined;
    try {
        return decodeURIComponent(value); // Vercel URI-encodes city names
    } catch {
        return value;
    }
}

export function describeHit(
    path: string,
    headers: Headers,
    salt: string | undefined,
    environment: string
): ApiHit {
    const ua = (headers.get("user-agent") ?? "").slice(0, 256);
    const ip =
        headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        headers.get("x-real-ip") ||
        "";
    return {
        path,
        format: format(path, headers.get("accept") ?? ""),
        client: classify(ua),
        user_agent: ua,
        country: header(headers, "x-vercel-ip-country"),
        region: header(headers, "x-vercel-ip-country-region"),
        city: header(headers, "x-vercel-ip-city"),
        visitor: salt && ip ? visitorId(salt, ip, ua) : undefined,
        environment,
    };
}

/** Send one `api_hit` event to PostHog. Never throws. */
export async function sendHit(key: string, hit: ApiHit): Promise<void> {
    try {
        await fetch("https://us.i.posthog.com/i/v0/e/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                api_key: key,
                event: "api_hit",
                distinct_id: hit.visitor ?? "anonymous-api-caller",
                properties: {
                    ...hit,
                    // No person profile, and no GeoIP lookup: the request comes
                    // from Vercel's server, so PostHog's lookup would be wrong.
                    // Location is taken from Vercel's headers above instead.
                    $process_person_profile: false,
                    $geoip_disable: true,
                },
            }),
            cache: "no-store",
        });
    } catch {}
}
