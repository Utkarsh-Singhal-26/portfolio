"use client";

import dynamic from "next/dynamic";

// The mascot is decoration; keep its code out of the first bundle.
export const GlobalMascotLazy = dynamic(
    () =>
        import("@/components/features/floating-mascot").then(
            (mod) => mod.GlobalMascot
        ),
    { ssr: false }
);
