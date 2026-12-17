"use client";

import { useEffect, useState } from "react";

import { useAgentView } from "@/components/ui/audience-toggle";
import { cn } from "@/lib/utils";

const SECTIONS = [
    "work",
    "experience",
    "open-source",
    "stack",
    "writing",
    "faq",
    "contact",
] as const;

/** Left-edge ruler: a major tick per section (active one in brand colour), label on hover. Hidden in agent view. */
export function SectionRail() {
    const agent = useAgentView();
    const [active, setActive] = useState<string>(SECTIONS[0]);

    useEffect(() => {
        const io = new IntersectionObserver(
            (entries) => {
                for (const e of entries)
                    if (e.isIntersecting) setActive(e.target.id);
            },
            { rootMargin: "-40% 0px -55% 0px" }
        );
        for (const id of SECTIONS) {
            const el = document.getElementById(id);
            if (el) io.observe(el);
        }
        return () => io.disconnect();
    }, []);

    if (agent) return null;

    return (
        <nav
            aria-label="Sections"
            className="hidden xl:flex top-1/2 left-8 z-40 fixed flex-col items-start -translate-y-1/2"
        >
            {SECTIONS.map((id, i) => (
                <div key={id} className="flex flex-col items-start">
                    {/* ruler minors between majors, like the drawing-sheet scale */}
                    {i > 0 && (
                        <span
                            aria-hidden="true"
                            className="flex flex-col gap-[5px] my-[5px]"
                        >
                            <span className="bg-foreground/30 w-2 h-px" />
                            <span className="bg-foreground/30 w-2 h-px" />
                            <span className="bg-foreground/30 w-2 h-px" />
                        </span>
                    )}
                    <a
                        href={`#${id}`}
                        aria-label={id}
                        aria-current={active === id ? "location" : undefined}
                        className="group relative flex items-center gap-3 cursor-target"
                    >
                        <span
                            className={cn(
                                "block h-[2px] transition-all duration-300 ease-premium",
                                active === id
                                    ? "w-6 bg-brand"
                                    : "w-4 bg-foreground/60 group-hover:w-6 group-hover:bg-foreground"
                            )}
                        />
                        <span
                            className={cn(
                                "font-mono text-[10px] uppercase tracking-widest transition-opacity",
                                active === id
                                    ? "text-brand opacity-100"
                                    : "text-foreground/60 opacity-0 xl:opacity-100 group-hover:opacity-100 group-hover:text-foreground group-focus-visible:opacity-100"
                            )}
                        >
                            {String(i + 1).padStart(2, "0")} {id}
                        </span>
                    </a>
                </div>
            ))}
        </nav>
    );
}
