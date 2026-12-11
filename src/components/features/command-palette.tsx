"use client";

// Loaded on demand by command-menu.tsx so cmdk stays out of the first bundle.

import {
    ArticleIcon,
    BriefcaseIcon,
    ChartLineUpIcon,
    CodeIcon,
    EnvelopeSimpleIcon,
    FileTextIcon,
    GithubLogoIcon,
    HouseIcon,
    LinkedinLogoIcon,
    MagnifyingGlassIcon,
    MoonIcon,
    QuestionIcon,
    ShieldCheckIcon,
    StackIcon,
    SunIcon,
} from "@phosphor-icons/react";
import { Command } from "cmdk";
import { useTheme } from "next-themes";
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useState,
    type ComponentProps,
} from "react";

import {
    Kbd,
    SECTION_SHORTCUTS,
} from "@/components/features/command-shortcuts";
import { openConsent } from "@/components/features/consent-banner";
import { CornerMarks } from "@/components/ui/blueprint";
import { ENDPOINTS } from "@/content/api";
import { DATA } from "@/content/data";
import { FAQ } from "@/content/faq";
import {
    ACCENT_HEX,
    ACCENTS,
    accentSwatchStyle,
    setAccent,
} from "@/lib/accent";
import { track, trackHref } from "@/lib/analytics";
import { setThemeAtPointer } from "@/lib/theme-transition";
import { cn } from "@/lib/utils";
const JUMP = [
    {
        href: "/",
        label: "Home",
        icon: HouseIcon,
        keywords: ["top", "header"],
    },
    {
        href: "/#work",
        label: "Work",
        icon: StackIcon,
        keywords: DATA.projects.map((project) => project.name),
    },
    {
        href: "/#experience",
        label: "Experience",
        icon: BriefcaseIcon,
        keywords: DATA.experience.map((company) => company.name),
    },
    {
        href: "/#open-source",
        label: "Open source",
        icon: GithubLogoIcon,
        keywords: ["github", "pull", "prs"],
    },
    {
        href: "/#stack",
        label: "Stack",
        icon: StackIcon,
        keywords: ["tools", "skills"],
    },
    {
        href: "/#writing",
        label: "Writing",
        icon: ArticleIcon,
        keywords: ["blog", "articles"],
    },
    {
        href: "/developers",
        label: "Developers",
        icon: CodeIcon,
        keywords: ["api", "llms", "openapi", "curl", "agents", "json"],
    },
    {
        href: "/#faq",
        label: "FAQ",
        icon: QuestionIcon,
        keywords: ["questions", "help", "answers"],
    },
    {
        href: "/#contact",
        label: "Contact",
        icon: EnvelopeSimpleIcon,
        keywords: ["email", "hire"],
    },
    {
        href: "/activity",
        label: "Activity",
        icon: ChartLineUpIcon,
        keywords: [
            "github",
            "contributions",
            "commits",
            "wakatime",
            "coding time",
            "streak",
        ],
    },
    {
        href: "/resume",
        label: "Resume",
        icon: FileTextIcon,
        keywords: ["cv", "pdf", "hire"],
    },
    {
        href: "/privacy",
        label: "Privacy policy",
        icon: ShieldCheckIcon,
        keywords: ["cookies", "data", "analytics", "gdpr"],
    },
] as const;

export function CommandPalette({
    consent,
    open,
    setOpen,
    goTo,
}: {
    consent: boolean;
    open: boolean;
    setOpen: (open: boolean) => void;
    goTo: (href: string) => void;
}) {
    const { setTheme, resolvedTheme } = useTheme();
    const [search, setSearch] = useState("");

    useEffect(() => {
        if (open) track("command_menu_opened", {});
    }, [open]);

    // Opened from state, not a Dialog.Trigger, so Radix has nothing to return
    // focus to. Layout effect runs before Radix moves focus into the input.
    useLayoutEffect(() => {
        if (!open) return;
        const previous = document.activeElement as HTMLElement | null;
        return () => {
            requestAnimationFrame(() => {
                if (document.activeElement === document.body)
                    previous?.focus({ preventScroll: true });
            });
        };
    }, [open]);

    const onOpenChange = useCallback(
        (next: boolean) => {
            setOpen(next);
            if (!next) setSearch("");
        },
        [setOpen]
    );

    const run = useCallback(
        (action: () => void) => {
            setOpen(false);
            setSearch("");
            action();
        },
        [setOpen]
    );

    return (
        <Command.Dialog
            open={open}
            onOpenChange={onOpenChange}
            label="Command menu"
            loop
            overlayClassName="z-[80] fixed inset-0 bg-foreground/20"
            contentClassName="z-[80] top-[18vh] fixed left-1/2 -translate-x-1/2 w-[min(92vw,36rem)] outline-none"
            className="relative bg-secondary border border-foreground/20 text-foreground"
        >
            <CornerMarks />
            <h2 className="sr-only">Command menu</h2>
            <div className="relative">
                <MagnifyingGlassIcon
                    size={16}
                    weight="light"
                    className="top-1/2 left-5 absolute text-muted-foreground -translate-y-1/2"
                />
                <Command.Input
                    value={search}
                    onValueChange={setSearch}
                    placeholder="Type to jump..."
                    className="bg-transparent px-12 py-4 border-line border-b outline-none w-full text-[15px] placeholder:text-muted-foreground"
                />
            </div>

            <Command.List className="max-h-[min(60vh,32rem)] overflow-y-auto overscroll-contain">
                <Command.Empty className="px-5 py-8 text-muted-foreground text-sm">
                    Nothing matches.
                </Command.Empty>

                <Command.Group heading="Jump" data-cols="2">
                    {JUMP.map((item) => (
                        <CommandItem
                            key={item.href}
                            value={item.label}
                            keywords={[...item.keywords]}
                            onSelect={() => run(() => goTo(item.href))}
                        >
                            <item.icon size={16} weight="light" />
                            {item.label}
                            <ShortcutKey
                                value={
                                    SECTION_SHORTCUTS.find(
                                        (entry) => entry.href === item.href
                                    )?.key
                                }
                            />
                        </CommandItem>
                    ))}
                    {consent ? (
                        <CommandItem
                            value="Cookie settings"
                            keywords={["consent", "privacy", "analytics"]}
                            onSelect={() => run(openConsent)}
                        >
                            <ShieldCheckIcon size={16} weight="light" />
                            Cookie settings
                            <ShortcutKey value="k" />
                        </CommandItem>
                    ) : null}
                </Command.Group>

                <Command.Group heading="Work">
                    {DATA.projects.map((project) => (
                        <CommandItem
                            key={project.href}
                            value={project.name}
                            keywords={project.stack}
                            onSelect={() => run(() => goTo(project.href))}
                        >
                            <StackIcon size={16} weight="light" />
                            {project.name}
                        </CommandItem>
                    ))}
                </Command.Group>

                <Command.Group heading="Writing">
                    {DATA.writing.map((item) => (
                        <CommandItem
                            key={item.href}
                            value={item.title}
                            keywords={["article", "post"]}
                            onSelect={() => run(() => goTo(item.href))}
                        >
                            <ArticleIcon size={16} weight="light" />
                            <span className="truncate">{item.title}</span>
                        </CommandItem>
                    ))}
                </Command.Group>

                <Command.Group heading="Questions">
                    {FAQ.map((item) => (
                        <CommandItem
                            key={item.question}
                            value={item.question}
                            keywords={["faq", "question"]}
                            onSelect={() => run(() => goTo("/#faq"))}
                        >
                            <QuestionIcon size={16} weight="light" />
                            <span className="truncate">{item.question}</span>
                        </CommandItem>
                    ))}
                </Command.Group>

                <Command.Group heading="API">
                    {ENDPOINTS.map((endpoint) => (
                        <CommandItem
                            key={endpoint.path}
                            value={endpoint.path}
                            keywords={["api", "endpoint"]}
                            onSelect={() =>
                                run(() =>
                                    window.open(
                                        endpoint.path,
                                        "_blank",
                                        "noopener,noreferrer"
                                    )
                                )
                            }
                        >
                            <CodeIcon size={16} weight="light" />
                            <span className="font-mono text-[13px] truncate">
                                {endpoint.path}
                            </span>
                        </CommandItem>
                    ))}
                </Command.Group>

                <Command.Group heading="Connect" data-cols="2">
                    <CommandItem
                        value="Email"
                        keywords={["mail", "contact"]}
                        onSelect={() =>
                            run(() => goTo(`mailto:${DATA.header.email}`))
                        }
                    >
                        <EnvelopeSimpleIcon size={16} weight="light" />
                        Email
                    </CommandItem>
                    <CommandItem
                        value="Resume PDF"
                        keywords={["cv", "download", "print"]}
                        onSelect={() =>
                            run(() => {
                                trackHref("/resume.pdf", "command_menu");
                                window.open(
                                    "/resume.pdf",
                                    "_blank",
                                    "noopener,noreferrer"
                                );
                            })
                        }
                    >
                        <FileTextIcon size={16} weight="light" />
                        Resume PDF
                    </CommandItem>
                    <CommandItem
                        value="GitHub"
                        onSelect={() => run(() => goTo(DATA.header.github))}
                    >
                        <GithubLogoIcon size={16} weight="light" />
                        GitHub
                    </CommandItem>
                    <CommandItem
                        value="LinkedIn"
                        onSelect={() => run(() => goTo(DATA.header.linkedin))}
                    >
                        <LinkedinLogoIcon size={16} weight="light" />
                        LinkedIn
                    </CommandItem>
                </Command.Group>

                <Command.Group heading="Theme" data-cols="2">
                    <CommandItem
                        value="Light theme"
                        keywords={["day"]}
                        onSelect={() =>
                            void setThemeAtPointer("light", setTheme)
                        }
                    >
                        <SunIcon size={16} weight="light" />
                        Light
                    </CommandItem>
                    <CommandItem
                        value="Dark theme"
                        keywords={["night"]}
                        onSelect={() =>
                            void setThemeAtPointer("dark", setTheme)
                        }
                    >
                        <MoonIcon size={16} weight="light" />
                        Dark
                    </CommandItem>
                </Command.Group>

                <Command.Group heading="Accent" data-cols="2">
                    {ACCENTS.map((name) => (
                        <CommandItem
                            key={name}
                            value={`${name} accent`}
                            keywords={["accent", "color", "colour"]}
                            onSelect={() => run(() => setAccent(name))}
                        >
                            <span
                                data-accent={name}
                                aria-hidden="true"
                                className="border border-line size-3.5"
                                style={accentSwatchStyle}
                            />
                            <span className="capitalize">{name}</span>
                            <span className="ml-auto font-mono text-[11px] text-muted-foreground">
                                {
                                    ACCENT_HEX[name][
                                        resolvedTheme === "light"
                                            ? "light"
                                            : "dark"
                                    ]
                                }
                            </span>
                        </CommandItem>
                    ))}
                </Command.Group>
            </Command.List>

            <div className="space-y-1.5 px-5 py-3 border-line border-t">
                <p className="font-mono text-[11px] text-muted-foreground text-center">
                    <Kbd>t</Kbd> theme
                    <span className="inline-block w-2" />
                    <Kbd>?</Kbd> all shortcuts
                </p>
                <p className="font-mono text-[11px] text-muted-foreground text-center">
                    <Kbd>⌘K</Kbd> or <Kbd>/</Kbd> search
                    <span className="inline-block w-2" />
                    <Kbd>↑</Kbd>
                    <Kbd>↓</Kbd>
                    <Kbd>↵</Kbd>
                    <Kbd>esc</Kbd>
                </p>
            </div>
        </Command.Dialog>
    );
}

function CommandItem({
    children,
    className,
    ...props
}: ComponentProps<typeof Command.Item>) {
    return (
        <Command.Item
            className={cn(
                "flex items-center gap-3 px-5 py-3 border-line border-b text-foreground/80 text-sm cursor-target select-none",
                "data-[selected=true]:bg-foreground/5 data-[selected=true]:text-foreground",
                className
            )}
            {...props}
        >
            {children}
        </Command.Item>
    );
}

/** Right-aligned key hint on a command row; nothing when the row has no key. */
function ShortcutKey({ value }: { value?: string }) {
    return value ? (
        <span className="ml-auto" aria-hidden="true">
            <Kbd>{value}</Kbd>
        </span>
    ) : null;
}
