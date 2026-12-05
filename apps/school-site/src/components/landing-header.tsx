"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Button } from "@sms/ui";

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

  const links = [
    { href: "#about", label: "About" },
    { href: "#academics", label: "Portals" },
    ...(showAdmissions ? [{ href: "#admissions", label: "Admissions" }] : []),
    ...(showGallery ? [{ href: "#gallery", label: "Gallery" }] : []),
    { href: "#contact", label: "Contact" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 min-w-0">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={name}
              className="h-10 w-10 rounded-[var(--radius-sm)] object-contain shrink-0"
            />
          ) : (
            <div className="h-10 w-10 rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-sm font-semibold shrink-0">
              {shortName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-base font-semibold text-[var(--foreground)] truncate">
              {name}
            </div>
            {subtitle ? (
              <div className="text-xs text-[var(--foreground-muted)] truncate">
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
              className="text-sm font-semibold text-[var(--foreground-muted)] hover:text-[var(--foreground)] transition-colors"
            >
              {item.label}
            </a>
          ))}
          <Link href="/login">
            <Button size="sm">Portal log in</Button>
          </Link>
        </nav>

        <div className="flex md:hidden items-center gap-2">
          <Link href="/login">
            <Button size="sm">Log in</Button>
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border)] text-[var(--foreground-muted)]"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="md:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 space-y-2">
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block py-2 text-base font-semibold text-[var(--foreground-muted)]"
            >
              {item.label}
            </a>
          ))}
        </div>
      ) : null}
    </header>
  );
}
