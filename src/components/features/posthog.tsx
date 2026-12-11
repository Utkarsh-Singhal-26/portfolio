"use client";

import { useEffect } from "react";

import { CONSENT_KEY } from "@/components/features/consent-banner";
import { setAnalyticsClient, trackHref } from "@/lib/analytics";

// One delegated listener covers every anchor; see lib/analytics for the events.
function onClick(e: MouseEvent) {
    const a = (e.target as Element | null)?.closest?.("a[href]");
    if (a instanceof HTMLAnchorElement) trackHref(a.href, "link");
}

// Run `fn` once the page has loaded and the main thread is idle, so the SDK
// never competes with hydration or first input.
function whenIdle(fn: () => void) {
    let cancelled = false;
    let handle = 0;
    const run = () => {
        if (cancelled) return;
        if (typeof window.requestIdleCallback === "function")
            handle = window.requestIdleCallback(fn, { timeout: 5000 });
        else handle = window.setTimeout(fn, 2000);
    };
    if (document.readyState === "complete") run();
    else window.addEventListener("load", run, { once: true });
    return () => {
        cancelled = true;
        window.removeEventListener("load", run);
        if (typeof window.cancelIdleCallback === "function")
            window.cancelIdleCallback(handle);
        else window.clearTimeout(handle);
    };
}

// Capturing and storage are both off until the visitor accepts (or accepted
// earlier); applyConsent() flips them afterwards. posthog-js is fetched on
// idle rather than bundled with the page.
export function PostHog({ apiKey }: { apiKey: string }) {
    useEffect(() => {
        let alive = true;
        const cancelIdle = whenIdle(() => {
            void import("posthog-js").then(({ default: posthog }) => {
                if (!alive) return;
                let granted = false;
                try {
                    granted = localStorage.getItem(CONSENT_KEY) === "granted";
                } catch {}
                posthog.init(apiKey, {
                    api_host: "/ingest", // proxied in next.config.ts, dodges ad blockers
                    ui_host: "https://us.posthog.com",
                    defaults: "2026-08-30", // latest snapshot; page views on history change (App Router)
                    opt_out_capturing_by_default: !granted,
                    // Without this, ph_* cookies are written even while opted out.
                    opt_out_persistence_by_default: true,
                    person_profiles: "identified_only",
                    capture_exceptions: true, // error tracking
                });
                setAnalyticsClient(posthog);
            });
        });
        document.addEventListener("click", onClick);
        return () => {
            alive = false;
            cancelIdle();
            document.removeEventListener("click", onClick);
        };
    }, [apiKey]);
    return null;
}
