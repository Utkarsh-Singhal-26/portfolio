"use client";

import { useTheme } from "next-themes";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";

import {
    Kbd,
    SECTION_SHORTCUTS,
} from "@/components/features/command-shortcuts";
import { openConsent } from "@/components/features/consent-banner";
import { go } from "@/components/features/route-band";
import { setAgentView, useAgentView } from "@/components/ui/audience-toggle";
import { CornerMarks } from "@/components/ui/blueprint";
import { toggleThemeFromPointer } from "@/components/ui/theme-toggle";
import { trackHref } from "@/lib/analytics";
import { isTypingTarget } from "@/lib/utils";

// cmdk (and the palette's rows) load only once the menu is likely to be used.
const CommandPalette = dynamic(
    () =>
        import("@/components/features/command-palette").then(
            (mod) => mod.CommandPalette
        ),
    { ssr: false }
);

const GLOBAL_SHORTCUTS = [
    { key: "⌘K", label: "Open command menu" },
    { key: "/", label: "Open command menu" },
    { key: "?", label: "Show shortcuts" },
    { key: "t", label: "Toggle theme" },
    { key: "v", label: "Toggle human / agent view" },
    { key: "esc", label: "Close menu or help" },
] as const;

const COOKIE_SHORTCUT = { key: "k", label: "Cookie settings" } as const;

type CommandMenuContextValue = {
    consent: boolean;
    open: boolean;
    setOpen: (open: boolean | ((value: boolean) => boolean)) => void;
};

const CommandMenuContext = createContext<CommandMenuContextValue | null>(null);

export function useCommandMenu() {
    const context = useContext(CommandMenuContext);
    if (!context) {
        throw new Error("useCommandMenu must be used within CommandMenu");
    }
    return context;
}

function useGoTo() {
    const router = useRouter();

    return useCallback(
        (href: string) => {
            if (href.startsWith("http") || href.startsWith("mailto:")) {
                trackHref(href, "command_menu");
                window.open(href, "_blank", "noopener,noreferrer");
                return;
            }

            if (href === "/" && window.location.pathname === "/") {
                window.scrollTo({ top: 0, behavior: "smooth" });
                history.replaceState(null, "", "/");
                return;
            }

            if (href.startsWith("/#") && window.location.pathname === "/") {
                const section = document.getElementById(href.slice(2));
                section?.scrollIntoView({ behavior: "smooth" });
                history.replaceState(null, "", href);
                // Move keyboard focus with the scroll so Tab continues from the section.
                if (section)
                    setTimeout(() => {
                        section.tabIndex = -1;
                        section.focus({ preventScroll: true });
                    });
                return;
            }

            go(router, href);
        },
        [router]
    );
}

export function CommandMenu({
    children,
    consent = false,
}: {
    children: ReactNode;
    /** The cookie banner exists, so Cookie settings does something. */
    consent?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
    const goTo = useGoTo();
    const { setTheme, resolvedTheme } = useTheme();
    const agent = useAgentView();
    const [armed, setArmed] = useState(false);

    // Fetch the palette on the first sign of a visitor (pointer, key, touch)
    // or when it is opened, never during load.
    if (open && !armed) setArmed(true);
    useEffect(() => {
        if (armed) return;
        const arm = () => setArmed(true);
        const events = ["pointerdown", "mousemove", "keydown", "touchstart"];
        for (const e of events)
            window.addEventListener(e, arm, { once: true, passive: true });
        return () => {
            for (const e of events) window.removeEventListener(e, arm);
        };
    }, [armed]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (helpOpen) {
                if (event.key === "Escape") {
                    event.preventDefault();
                    setHelpOpen(false);
                }
                return;
            }

            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === "k"
            ) {
                event.preventDefault();
                setOpen((value) => !value);
                return;
            }

            if (open || isTypingTarget(event.target)) return;
            if (event.metaKey || event.ctrlKey || event.altKey) return;

            if (event.key === "/") {
                event.preventDefault();
                setOpen(true);
                return;
            }

            if (event.key === "?") {
                event.preventDefault();
                setHelpOpen(true);
                return;
            }

            if (consent && event.key.toLowerCase() === "k") {
                event.preventDefault();
                openConsent();
                return;
            }

            if (event.key.toLowerCase() === "v") {
                event.preventDefault();
                setAgentView(!agent);
                return;
            }

            if (event.key.toLowerCase() === "t") {
                event.preventDefault();
                void toggleThemeFromPointer(resolvedTheme === "dark", setTheme);
                return;
            }

            const section = SECTION_SHORTCUTS.find(
                (item) => item.key === event.key.toLowerCase()
            );
            if (section) {
                event.preventDefault();
                goTo(section.href);
            }
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [agent, consent, goTo, helpOpen, open, resolvedTheme, setTheme]);

    return (
        <CommandMenuContext.Provider value={{ consent, open, setOpen }}>
            {children}
            {armed ? (
                <CommandPalette
                    consent={consent}
                    open={open}
                    setOpen={setOpen}
                    goTo={goTo}
                />
            ) : null}
            {helpOpen ? (
                <ShortcutHelp onClose={() => setHelpOpen(false)} />
            ) : null}
        </CommandMenuContext.Provider>
    );
}

function ShortcutHelp({ onClose }: { onClose: () => void }) {
    const { consent } = useCommandMenu();
    const ref = useRef<HTMLDialogElement>(null);

    // showModal gives focus trap, inert background and Escape for free.
    useEffect(() => {
        const dialog = ref.current;
        const previous = document.activeElement as HTMLElement | null;
        dialog?.showModal();
        return () => {
            dialog?.close();
            previous?.focus({ preventScroll: true });
        };
    }, []);

    return (
        <dialog
            ref={ref}
            aria-label="Keyboard shortcuts"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            className="bg-transparent backdrop:bg-transparent m-0 p-0 outline-none max-w-none max-h-none size-full overflow-visible"
        >
            <div
                role="presentation"
                className="fixed inset-0 bg-foreground/20"
                onClick={(event) => {
                    if (event.target === event.currentTarget) onClose();
                }}
            >
                <div className="top-[18vh] left-1/2 absolute bg-secondary border border-foreground/20 w-[min(92vw,36rem)] text-foreground -translate-x-1/2">
                    <CornerMarks />
                    <div className="px-5 py-4 border-line border-b">
                        <h2 className="font-medium text-sm tracking-tight">
                            Keyboard shortcuts
                        </h2>
                    </div>
                    <div className="space-y-5 px-5 py-4">
                        <ShortcutList
                            title="Sections"
                            items={SECTION_SHORTCUTS}
                        />
                        <ShortcutList
                            title="Global"
                            items={
                                consent
                                    ? [...GLOBAL_SHORTCUTS, COOKIE_SHORTCUT]
                                    : GLOBAL_SHORTCUTS
                            }
                        />
                    </div>
                    <div className="px-5 py-3 border-line border-t">
                        <p className="font-mono text-[11px] text-muted-foreground text-center">
                            Press <Kbd>esc</Kbd> to close
                        </p>
                    </div>
                </div>
            </div>
        </dialog>
    );
}

function ShortcutList({
    title,
    items,
}: {
    title: string;
    items: ReadonlyArray<{ key: string; label: string }>;
}) {
    return (
        <div>
            <p className="mb-2 font-mono text-[10px] text-muted-foreground uppercase tracking-[0.14em]">
                {title}
            </p>
            <ul className="gap-x-8 gap-y-2 grid sm:grid-cols-2">
                {items.map((item) => (
                    <li
                        key={item.key}
                        className="flex justify-between items-center gap-4 text-sm"
                    >
                        <span className="text-foreground/80">{item.label}</span>
                        <Kbd>{item.key}</Kbd>
                    </li>
                ))}
            </ul>
        </div>
    );
}
