import { Clapperboard, Moon, Settings2, Sun } from "lucide-react";
import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { cn } from "../lib/cn";
import { getStoredTheme, toggleTheme, type ThemeMode } from "../lib/theme";
import { BrandMark } from "./BrandMark";

const nav = [
  { to: "/channels", label: "Channels", icon: Clapperboard },
  { to: "/settings", label: "Settings", icon: Settings2 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => getStoredTheme());

  function onToggleTheme() {
    setTheme(toggleTheme());
  }

  return (
    <div className="ambient-bg min-h-svh md:grid md:h-svh md:grid-cols-[260px_1fr] md:overflow-hidden">
      <aside className="hidden h-svh flex-col border-r border-border bg-sidebar text-sidebar-foreground md:flex">
        <div className="animate-slide shrink-0 px-5 py-6">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div>
              <div className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                ErsatzTV
              </div>
              <div className="font-display text-lg font-normal tracking-[-0.01em]">
                Promo Generator
              </div>
            </div>
          </div>
        </div>

        <nav className="stagger flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center gap-2.5 rounded-sm px-3 py-2.5 text-sm transition-colors duration-[var(--dur-fast)]",
                    isActive
                      ? "bg-fill-selected text-foreground"
                      : "hover:bg-fill-hover",
                  )
                }
              >
                <Icon className="size-4 opacity-80 transition-transform group-hover:scale-110" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-border p-4">
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-sm border border-solid border-border bg-transparent p-0 text-foreground shadow-none hover:bg-fill-hover"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </button>
        </div>
      </aside>

      <div className="flex min-h-svh min-w-0 flex-col md:h-svh md:min-h-0 md:overflow-y-auto">
        <header className="flex items-center justify-between border-b border-border bg-background px-4 py-3 md:hidden">
          <div className="flex items-center gap-2 font-semibold">
            <BrandMark size="sm" className="rounded-lg" />
            Promo Generator
          </div>
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-sm border border-solid border-border bg-transparent p-0 text-foreground shadow-none hover:bg-fill-hover"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </button>
        </header>

        <div className="flex gap-2 overflow-x-auto border-b border-border px-3 py-2 md:hidden">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-3 py-1.5 text-sm transition-colors",
                    isActive
                      ? "bg-fill-selected text-foreground"
                      : "bg-fill hover:bg-fill-hover",
                  )
                }
              >
                <Icon className="size-3.5" />
                {item.label}
              </NavLink>
            );
          })}
        </div>

        <main className="mx-auto w-full max-w-[1400px] flex-1 animate-rise px-4 py-6 md:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
