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
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center gap-3 px-4 h-16 border-b border-[var(--border)]">
          {brandLogoUrl ? (
            <img
              src={brandLogoUrl}
              alt={brandName}
              className="h-8 w-8 rounded-[var(--radius-sm)] object-contain shrink-0"
            />
          ) : (
            <div className="h-8 w-8 rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-sm font-semibold shrink-0">
              {brandName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <span className="text-base font-semibold truncate">{brandName}</span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {sidebarItems.map((item) => (
            <LinkComponent
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-[var(--radius-sm)] px-3 min-h-[44px] text-base transition-colors",
                item.active
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold"
                  : "text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
              )}
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </LinkComponent>
          ))}
        </nav>

        <div className="border-t border-[var(--border)] p-3 space-y-1">
          <ThemeToggle />
          {userName ? (
            <div className="px-3 py-2 text-sm text-[var(--foreground-muted)] truncate">
              {userName}
            </div>
          ) : null}
          {onLogout ? (
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center gap-3 rounded-[var(--radius-sm)] px-3 min-h-[44px] text-base text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)] transition-colors"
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
      <header className="flex md:hidden items-center justify-between px-4 h-14 border-b border-[var(--border)] bg-[var(--surface)] sticky top-0 z-30">
        <div className="flex items-center gap-2 min-w-0">
          {brandLogoUrl ? (
            <img
              src={brandLogoUrl}
              alt={brandName}
              className="h-7 w-7 rounded-[var(--radius-sm)] object-contain shrink-0"
            />
          ) : (
            <div className="h-7 w-7 rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-xs font-semibold shrink-0">
              {brandName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <span className="text-base font-semibold truncate">{brandName}</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)]"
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
        <div className="md:hidden fixed inset-x-0 top-14 bottom-16 z-40 bg-[var(--surface)] border-b border-[var(--border)] p-4 overflow-y-auto space-y-2">
          {sidebarItems.map((item) => (
            <LinkComponent
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-[var(--radius-sm)] px-3 min-h-[44px] text-base",
                item.active
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold"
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
      <main className="flex-1 md:pl-64 pb-20 md:pb-8">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)] flex items-center justify-around h-16 px-1"
        aria-label="Mobile navigation"
      >
        {bottomItems.map((item) => (
          <LinkComponent
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center justify-center gap-1 min-w-[60px] min-h-[44px] px-2 rounded-[var(--radius-sm)] text-xs",
              item.active
                ? "text-[var(--primary)] font-semibold"
                : "text-[var(--foreground-muted)]"
            )}
          >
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
