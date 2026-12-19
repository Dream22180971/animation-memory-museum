"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Search, Sun, X } from "lucide-react";
import { NAV_LINKS, SECTION_LINKS, SITE_NAME, SITE_NAME_EN, THEME_STORAGE_KEY } from "@/lib/constants";
import GlobalSearch from "@/components/search/GlobalSearch";

const links = [...NAV_LINKS, ...SECTION_LINKS];
const mainLinks = links.filter(({ href }) => href !== "/#contribute" && href !== "/about");

function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // 存储受限时，本次站内导航仍沿用当前选择。
  }
}

export default function Navbar() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    const syncTheme = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) {
        document.documentElement.dataset.theme = event.newValue === "light" ? "light" : "dark";
      }
    };
    window.addEventListener("storage", syncTheme);
    return () => window.removeEventListener("storage", syncTheme);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        toggle.current?.focus();
      }
      if (e.key !== "/" || searchOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.matches("input, textarea, select"))) return;
      e.preventDefault();
      setMenuOpen(false);
      setSearchOpen(true);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [menuOpen, searchOpen]);

  return (
    <>
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-ink/10 bg-nav/95 backdrop-blur-lg" aria-label="主导航">
        <div className="site-shell flex h-[72px] items-center justify-between gap-2">
          <Link id="museum-home" href="/" className="group flex min-w-0 items-center gap-2.5" onClick={() => setMenuOpen(false)}>
            <svg
              className="brand-tv hidden shrink-0 min-[370px]:block"
              width="40"
              height="40"
              viewBox="0 0 48 48"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="brand-tv-gold" x1="8" y1="12" x2="40" y2="42" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#f8dba0" />
                  <stop offset=".55" stopColor="#e2a95c" />
                  <stop offset="1" stopColor="#b9793c" />
                </linearGradient>
                <linearGradient id="brand-tv-screen" x1="10" y1="17" x2="31" y2="35" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#ffe9b0" />
                  <stop offset=".55" stopColor="#f3b96b" />
                  <stop offset="1" stopColor="#c47b43" />
                </linearGradient>
                <radialGradient id="brand-tv-glow" cx="0" cy="0" r="1" gradientTransform="translate(20 26) rotate(90) scale(15 17)" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#fff5d6" stopOpacity=".55" />
                  <stop offset="1" stopColor="#fff5d6" stopOpacity="0" />
                </radialGradient>
              </defs>
              <path d="M19.5 12.8L12.7 5.4M28.5 12.8L35.3 5.4" stroke="url(#brand-tv-gold)" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="12.2" cy="4.9" r="1.5" fill="#f4cc82" />
              <circle cx="35.8" cy="4.9" r="1.5" fill="#f4cc82" />
              <rect x="4.5" y="12.5" width="39" height="27.5" rx="8" fill="#181510" stroke="url(#brand-tv-gold)" strokeWidth="2.3" />
              <path d="M10 16.4h28" stroke="#fff4df" strokeOpacity=".14" strokeWidth="1.2" strokeLinecap="round" />
              <rect x="9" y="17.2" width="22.5" height="17.4" rx="4.2" fill="url(#brand-tv-screen)" stroke="#6c5028" strokeWidth="1" />
              <rect x="9" y="17.2" width="22.5" height="17.4" rx="4.2" fill="url(#brand-tv-glow)" />
              <path d="M12.2 20.6c2.7-1.6 6.3-2 9.4-1.7" stroke="#fff9e8" strokeOpacity=".55" strokeWidth="1.1" strokeLinecap="round" />
              <path d="M17.9 22.5c0-.75.8-1.2 1.42-.82l5.3 3.2c.6.36.6 1.25 0 1.6l-5.3 3.2c-.62.38-1.42-.07-1.42-.82v-6.36Z" fill="#34200d" />
              <path d="M11.4 31.3h19" stroke="#6d431f" strokeOpacity=".24" strokeWidth=".9" />
              <path d="M11.4 32.9h19" stroke="#6d431f" strokeOpacity=".16" strokeWidth=".9" />
              <circle cx="37.1" cy="20.1" r="1.9" fill="#211b13" stroke="url(#brand-tv-gold)" strokeWidth="1.4" />
              <circle cx="37.1" cy="20.1" r=".6" fill="#f4cc82" />
              <circle cx="37.1" cy="26.1" r="1.9" fill="#211b13" stroke="url(#brand-tv-gold)" strokeWidth="1.4" />
              <circle cx="37.1" cy="26.1" r=".6" fill="#f4cc82" />
              <path d="M35.2 31.7h3.8M35.2 33.5h3.8M35.2 35.3h3.8" stroke="#e2a95c" strokeOpacity=".75" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M14.2 40.2l-1.1 3M33.8 40.2l1.1 3" stroke="url(#brand-tv-gold)" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <div className="min-w-0">
              <div className="retro-title truncate text-lg min-[390px]:text-xl xl:text-2xl">{SITE_NAME}</div>
              <div className="mt-1 hidden font-mono text-[10px] leading-none tracking-[.15em] text-primary uppercase sm:block">{SITE_NAME_EN}</div>
            </div>
          </Link>
          <div className="hidden h-full items-center gap-3.5 text-sm lg:flex min-[1120px]:gap-5 xl:gap-6 min-[1360px]:gap-8">
            {mainLinks.map(({ href, label }) => (
              <Link key={href} href={href} className="nav-link" aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>
                {label}
              </Link>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button className="retro-icon-button xl:gap-3 xl:rounded-xl xl:px-4" aria-label="搜索" onClick={() => { setMenuOpen(false); setSearchOpen(true); }}>
              <Search size={18} /><span className="hidden xl:inline">搜索馆藏</span><kbd className="hidden rounded border border-ink/20 px-1.5 font-mono text-xs text-muted xl:inline">/</kbd>
            </button>
            <button type="button" className="retro-icon-button size-11 text-primary-light" onClick={toggleTheme}>
              <span className="grid size-full place-items-center light:hidden" title="切换到浅色模式">
                <Sun size={19} aria-hidden="true" /><span className="sr-only">切换到浅色模式</span>
              </span>
              <span className="hidden size-full place-items-center light:grid" title="切换到深色模式">
                <Moon size={18} aria-hidden="true" /><span className="sr-only">切换到深色模式</span>
              </span>
            </button>
            <button ref={toggle} className="retro-icon-button lg:hidden" aria-label={menuOpen ? "关闭菜单" : "打开菜单"} aria-expanded={menuOpen} aria-controls="museum-menu" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div id="museum-menu" className="menu-panel max-h-[calc(100dvh-73px)] overflow-y-auto border-t border-card-border bg-background py-4 shadow-xl lg:hidden">
            <div className="site-shell grid grid-cols-2 gap-x-4 gap-y-1">
              {links.map(({ href, label }) => (
                <Link key={href} href={href} onClick={() => setMenuOpen(false)} aria-current={pathname === href ? "page" : undefined} className="rounded-lg px-3 py-3 text-sm text-muted hover:bg-card aria-[current]:text-primary">{label}</Link>
              ))}
            </div>
          </div>
        )}
      </nav>
      <GlobalSearch open={searchOpen} onClose={closeSearch} />
    </>
  );
}
