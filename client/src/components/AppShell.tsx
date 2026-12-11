import { Clapperboard, Moon, Settings2, Sun } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { getStoredTheme, toggleTheme, type ThemeMode } from "../lib/theme";
import { BrandMark } from "./BrandMark";

const nav = [
  { to: "/channels", label: "Channels", icon: Clapperboard },
  { to: "/settings", label: "Settings", icon: Settings2 },
];

/** Glides the selected fill between nav rows. The first placement does not move. */
function useNavIndicator<T extends HTMLElement>(pathname: string) {
  const navRef = useRef<T>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);

  const place = (animate: boolean) => {
    const navEl = navRef.current;
    const indicator = indicatorRef.current;
    if (!navEl || !indicator || navEl.getClientRects().length === 0) return;

    const active = navEl.querySelector<HTMLElement>("[aria-current='page']");
    if (!active) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!animate || !placed.current || reduce) {
      indicator.style.transition = "none";
    }

    indicator.style.width = `${active.offsetWidth}px`;
    indicator.style.height = `${active.offsetHeight}px`;
    indicator.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
    indicator.style.opacity = "1";

    if (!animate || !placed.current || reduce) {
      indicator.getBoundingClientRect();
      indicator.style.transition = "";
    }

    placed.current = true;
  };

  useLayoutEffect(() => {
    place(true);
  }, [pathname]);

  useLayoutEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;

    const observer = new ResizeObserver(() => place(false));
    observer.observe(navEl);
    return () => observer.disconnect();
  }, []);

  return { navRef, indicatorRef };
}

export function AppShell({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => getStoredTheme());
  const location = useLocation();
  const navigate = useNavigate();
  const desktopNav = useNavIndicator<HTMLElement>(location.pathname);
  const mobileNav = useNavIndicator<HTMLDivElement>(location.pathname);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor = (event.target as Element | null)?.closest("a");
      if (
        !anchor ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download")
      ) {
        return;
      }

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }

      if (
        !document.startViewTransition ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      const to = `${url.pathname}${url.search}${url.hash}`;
      document.startViewTransition(() => {
        flushSync(() => {
          navigate(to);
        });
      });
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [navigate]);

  return (
    <div className="backdrop relative isolate flex min-h-svh md:h-svh md:gap-2 md:overflow-hidden md:p-2">
      <img
        src="/backdrop.avif"
        alt=""
        className="backdrop-photo pointer-events-none fixed inset-0 -z-10 hidden size-full object-cover md:block"
      />

      <aside
        data-slot="app-sidebar"
        className="backdrop-sidebar hidden w-64 shrink-0 flex-col overflow-hidden rounded-2xl bg-sidebar/60 text-sidebar-foreground backdrop-blur-[34px] backdrop-saturate-150 md:flex md:h-full"
      >
        <div className="shrink-0 px-3 pt-4">
          <div className="flex h-10.5 items-center gap-1">
            <div className="flex min-w-0 flex-1 items-center gap-2 px-1">
              <BrandMark size="xs" />
              <div className="truncate font-display text-lg leading-none tracking-[-0.01em]">
                Promo Generator
              </div>
            </div>
            <button
              type="button"
              className="flex size-8.5 shrink-0 items-center justify-center rounded-sm border-0 bg-transparent p-0 text-muted-foreground shadow-none transition-colors duration-(--dur-fast) hover:bg-fill-hover hover:text-foreground"
              onClick={() => setTheme(toggleTheme())}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
            </button>
          </div>
        </div>

        <nav
          ref={desktopNav.navRef}
          className="relative isolate mt-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-3"
        >
          <span
            ref={desktopNav.indicatorRef}
            aria-hidden
            className="nav-indicator pointer-events-none absolute top-0 left-0 z-0 rounded-sm bg-fill-selected opacity-0 transition-[transform,width,height] duration-(--dur-base) ease-in-out"
          />
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className="nav-row group relative z-10 flex h-9 items-center gap-3 rounded-sm ps-4 pe-3 text-sm font-medium text-muted-foreground outline-none transition-colors duration-(--dur-fast) before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-fill-hover before:opacity-0 before:transition-opacity before:duration-(--dur-fast) hover:text-foreground hover:before:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring aria-[current=page]:text-foreground aria-[current=page]:hover:before:opacity-0"
              >
                <Icon className="size-[17px] shrink-0 text-muted-foreground group-aria-[current=page]:text-foreground" />
                <span className="grid min-w-0 flex-1">
                  <span className="nav-row-plain col-start-1 row-start-1 truncate">
                    {item.label}
                  </span>
                  <span
                    aria-hidden
                    className="nav-row-strong col-start-1 row-start-1 truncate font-semibold"
                  >
                    {item.label}
                  </span>
                </span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="backdrop-panel flex min-h-svh min-w-0 flex-1 flex-col bg-surface md:h-full md:min-h-0 md:overflow-y-auto md:rounded-2xl">
        <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3 md:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <BrandMark size="xs" />
            <div className="truncate font-display text-lg leading-none tracking-[-0.01em]">
              Promo Generator
            </div>
            <button
              type="button"
              className="flex size-8.5 shrink-0 items-center justify-center rounded-sm border-0 bg-transparent p-0 text-muted-foreground shadow-none transition-colors duration-(--dur-fast) hover:bg-fill-hover hover:text-foreground"
              onClick={() => setTheme(toggleTheme())}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
            </button>
          </div>
        </header>

        <div
          ref={mobileNav.navRef}
          className="relative isolate flex gap-2 overflow-x-auto border-b border-border/70 px-3 py-2 md:hidden"
        >
          <span
            ref={mobileNav.indicatorRef}
            aria-hidden
            className="nav-indicator pointer-events-none absolute top-0 left-0 z-0 rounded-sm bg-fill-selected opacity-0 transition-[transform,width,height] duration-(--dur-base) ease-in-out"
          />
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className="relative z-10 inline-flex h-9 items-center gap-1.5 rounded-sm px-3 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none transition-colors duration-(--dur-fast) before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-fill-hover before:opacity-0 before:transition-opacity before:duration-(--dur-fast) hover:text-foreground hover:before:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring aria-[current=page]:font-semibold aria-[current=page]:text-foreground aria-[current=page]:hover:before:opacity-0"
              >
                <Icon className="size-3.5 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </div>

        <main
          data-slot="settings-content"
          className="settings-content mx-auto w-full flex-1 animate-rise px-4 py-6 pb-24 md:px-8 md:pt-10"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
