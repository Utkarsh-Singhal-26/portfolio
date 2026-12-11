import type { ReactNode } from "react";

export const SECTION_SHORTCUTS = [
    { key: "h", label: "Home", href: "/" },
    { key: "w", label: "Work", href: "/#work" },
    { key: "e", label: "Experience", href: "/#experience" },
    { key: "o", label: "Open source", href: "/#open-source" },
    { key: "c", label: "Contact", href: "/#contact" },
    { key: "d", label: "Developers", href: "/developers" },
    { key: "a", label: "Activity", href: "/activity" },
    { key: "r", label: "Resume", href: "/resume" },
    { key: "p", label: "Privacy policy", href: "/privacy" },
] as const;

export function Kbd({ children }: { children: ReactNode }) {
    return (
        <kbd className="inline-flex items-center px-1.5 border border-line h-5 font-mono text-[11px] text-muted-foreground">
            {children}
        </kbd>
    );
}
