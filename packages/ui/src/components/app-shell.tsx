"use client";

import * as React from "react";
import { LogOut, Menu, X } from "lucide-react";
import { cn } from "../lib/utils";
import { ThemeToggle } from "./theme-toggle";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
}

export interface AppShellProps {
  brandName: string;
  brandLogoUrl?: string | null;
  navItems: NavItem[];
  userName?: string;
  onLogout?: () => void;
  LinkComponent?: React.ElementType;
  children: React.ReactNode;
}

export function AppShell({
  brandName,
  brandLogoUrl,
  navItems,
  userName,
  onLogout,
  LinkComponent = "a",
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  // Part 6: at most 7 items in sidebar, at most 5 in bottom nav
  const sidebarItems = navItems.slice(0, 7);
  const bottomItems = navItems.slice(0, 4);
  const hasMoreItems = navItems.length > 4;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col md:flex-row">
      {/* Desktop Sidebar — Institutional Primary Theme */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-[var(--primary)] text-white shadow-lg">
        <div className="flex items-center gap-3 px-4 h-16 border-b border-white/15">
          {brandLogoUrl ? (
            <img
              src={brandLogoUrl}
              alt={brandName}
              className="h-9 w-9 rounded-md object-contain bg-white/95 p-0.5 shrink-0"
            />
          ) : (
            <div className="h-9 w-9 rounded-md bg-[var(--accent)] text-[#0a2b3d] flex items-center justify-center text-sm font-bold shrink-0">
              {brandName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <span className="text-base font-bold tracking-tight truncate text-white">
            {brandName}
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {sidebarItems.map((item) => (
            <LinkComponent
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 min-h-[44px] text-sm sm:text-base transition-colors",
                item.active
                  ? "bg-[var(--accent)] text-[#0a2b3d] font-bold shadow-sm"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              )}
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </LinkComponent>
          ))}
        </nav>

        <div className="border-t border-white/15 p-3 space-y-1.5">
          <div className="px-1">
            <ThemeToggle />
          </div>
          {userName ? (
            <div className="px-3 py-1.5 text-xs font-medium text-white/75 truncate">
              {userName}
            </div>
          ) : null}
          {onLogout ? (
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 min-h-[44px] text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white transition-colors"
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                <LogOut className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span>Log out</span>
            </button>
          ) : null}
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="flex md:hidden items-center justify-between px-4 h-14 bg-[var(--primary)] text-white sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          {brandLogoUrl ? (
            <img
              src={brandLogoUrl}
              alt={brandName}
              className="h-7 w-7 rounded-md object-contain bg-white/95 p-0.5 shrink-0"
            />
          ) : (
            <div className="h-7 w-7 rounded-md bg-[var(--accent)] text-[#0a2b3d] flex items-center justify-center text-xs font-bold shrink-0">
              {brandName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <span className="text-base font-bold tracking-tight truncate text-white">
            {brandName}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white hover:bg-white/10"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" strokeWidth={1.75} />
          ) : (
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          )}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="md:hidden fixed inset-x-0 top-14 bottom-16 z-40 bg-[var(--surface)] border-b border-[var(--border)] p-4 overflow-y-auto space-y-2 shadow-xl">
          {sidebarItems.map((item) => (
            <LinkComponent
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 min-h-[46px] text-base",
                item.active
                  ? "bg-[var(--primary)] text-white font-semibold"
                  : "text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)]"
              )}
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </LinkComponent>
          ))}
          <div className="pt-4 border-t border-[var(--border)] space-y-2">
            <ThemeToggle />
            {userName ? (
              <div className="px-3 py-1 text-sm text-[var(--foreground-muted)]">
                Signed in as {userName}
              </div>
            ) : null}
            {onLogout ? (
              <button
                type="button"
                onClick={onLogout}
                className="flex w-full items-center gap-3 rounded-[var(--radius-sm)] px-3 min-h-[44px] text-base text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)]"
              >
                <LogOut className="h-5 w-5" strokeWidth={1.75} />
                <span>Log out</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-10">
        <div className="mx-auto max-w-5xl px-3.5 py-5 sm:px-6 sm:py-6 lg:px-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md shadow-[0_-4px_12px_rgba(10,43,61,0.06)] flex items-center justify-around h-16 px-1"
        aria-label="Mobile navigation"
      >
        {bottomItems.map((item) => (
          <LinkComponent
            key={item.href}
            href={item.href}
            className={cn(
              "relative flex flex-col items-center justify-center gap-1 min-w-[60px] min-h-[44px] px-2 rounded-lg text-[11px]",
              item.active
                ? "text-[var(--primary)] font-bold"
                : "text-[var(--foreground-muted)]"
            )}
          >
            {item.active ? (
              <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-[var(--accent)]" />
            ) : null}
            <span className="inline-flex h-5 w-5 items-center justify-center">
              {item.icon}
            </span>
            <span className="truncate max-w-[72px]">{item.label}</span>
          </LinkComponent>
        ))}
        {hasMoreItems ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="flex flex-col items-center justify-center gap-1 min-w-[60px] min-h-[44px] px-2 rounded-[var(--radius-sm)] text-xs text-[var(--foreground-muted)]"
          >
            <span className="inline-flex h-5 w-5 items-center justify-center">
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <span>More</span>
          </button>
        ) : null}
      </nav>
    </div>
  );
}
