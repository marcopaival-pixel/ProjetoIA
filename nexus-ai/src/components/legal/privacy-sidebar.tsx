"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { SIDEBAR_NAV } from "@/lib/legal/privacy-content";

type PrivacySidebarProps = {
  activeId: string;
  onNavigate: (id: string) => void;
};

export function PrivacySidebar({ activeId, onNavigate }: PrivacySidebarProps) {
  const [isSticky, setIsSticky] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsSticky(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <nav
        className="mb-6 flex gap-2 overflow-x-auto pb-2 lg:hidden"
        aria-label="Navegação da política"
      >
        {SIDEBAR_NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              activeId === item.id
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <aside
        className={cn(
          "hidden lg:block lg:w-56 xl:w-64",
          isSticky && "lg:sticky lg:top-24 lg:self-start"
        )}
      >
        <nav
          className="landing-glass rounded-2xl p-4"
          aria-label="Navegação lateral da política"
        >
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Navegação
          </p>
          <ul className="space-y-1">
            {SIDEBAR_NAV.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={cn(
                    "w-full rounded-lg px-3 py-2 text-left text-sm transition-colors",
                    activeId === item.id
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </>
  );
}
