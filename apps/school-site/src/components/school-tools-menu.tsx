"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Button } from "@sms/ui";

export function SchoolToolsMenu() {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="relative inline-block">
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span>School tools</span>
        <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
      </Button>

      {open ? (
        <div className="absolute left-0 mt-2 w-56 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-1.5 z-30 space-y-1">
          <Link
            href="/admin/attendance"
            onClick={() => setOpen(false)}
            className="block rounded-[var(--radius-sm)] px-3 py-2 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
          >
            Student attendance
          </Link>
          <Link
            href="/admin/settings"
            onClick={() => setOpen(false)}
            className="block rounded-[var(--radius-sm)] px-3 py-2 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
          >
            Visibility and weights
          </Link>
          <Link
            href="/admin/timetable"
            onClick={() => setOpen(false)}
            className="block rounded-[var(--radius-sm)] px-3 py-2 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
          >
            Timetable builder
          </Link>
          <Link
            href="/admin/terms"
            onClick={() => setOpen(false)}
            className="block rounded-[var(--radius-sm)] px-3 py-2 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
          >
            Academic years &amp; terms
          </Link>
        </div>
      ) : null}
    </div>
  );
}
