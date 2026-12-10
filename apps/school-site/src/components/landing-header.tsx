"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export function LandingHeader({
  name,
  shortName,
  subtitle,
  logoUrl,
  showAdmissions,
  showGallery,
}: {
  name: string;
  shortName: string;
  subtitle: string;
  logoUrl: string | null;
  showAdmissions: boolean;
  showGallery: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [solid, setSolid] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "#about", label: "About" },
    { href: "#academics", label: "Portals" },
    ...(showAdmissions ? [{ href: "#admissions", label: "Admissions" }] : []),
    ...(showGallery ? [{ href: "#gallery", label: "Gallery" }] : []),
    { href: "#contact", label: "Contact" },
  ];

  return (
    <header
      className={
        solid
          ? "fixed inset-x-0 top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/95 text-[var(--foreground)] backdrop-blur-md shadow-sm transition-all duration-300"
          : "fixed inset-x-0 top-0 z-40 bg-transparent text-white transition-all duration-300"
      }
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 min-w-0">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={name}
              className="h-10 w-10 rounded-md object-contain bg-white/95 p-0.5 shrink-0"
            />
          ) : (
            <div className="h-10 w-10 rounded-md bg-[var(--accent)] text-[#0a2b3d] flex items-center justify-center text-sm font-bold shrink-0">
              {shortName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-base font-bold tracking-tight truncate">
              {name}
            </div>
            {subtitle ? (
              <div
                className={
                  solid
                    ? "text-[11px] font-semibold uppercase tracking-wider text-[#1e633e] truncate"
                    : "text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)] truncate"
                }
              >
                {subtitle}
              </div>
            ) : null}
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="relative py-1 text-sm font-medium opacity-90 hover:opacity-100 transition-opacity after:absolute after:left-0 after:bottom-0 after:h-0.5 after:w-full after:origin-left after:scale-x-0 after:bg-[var(--accent)] after:transition-transform after:duration-300 hover:after:scale-x-100"
            >
              {item.label}
            </a>
          ))}
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-bold text-[#0a2b3d] shadow-md transition-transform hover:-translate-y-0.5"
          >
            Portal log in
          </Link>
        </nav>

        <div className="flex md:hidden items-center gap-2">
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-bold text-[#0a2b3d]"
          >
            Log in
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-current/40"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="md:hidden border-t border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] px-4 py-3 space-y-2 shadow-lg">
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block py-2 text-base font-semibold text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
            >
              {item.label}
            </a>
          ))}
        </div>
      ) : null}
    </header>
  );
}
