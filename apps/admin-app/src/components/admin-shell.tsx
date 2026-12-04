"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Activity,
  Building2,
  CreditCard,
  FileCheck,
  Home,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@sms/ui";

export function AdminShell({
  userName,
  children,
}: {
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const navItems = [
    {
      href: "/",
      label: "Home",
      icon: <Home className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname === "/",
    },
    {
      href: "/schools",
      label: "Schools",
      icon: <Building2 className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/schools"),
    },
    {
      href: "/payments",
      label: "Payments",
      icon: <CreditCard className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/payments"),
    },
    {
      href: "/payouts",
      label: "Payouts",
      icon: <FileCheck className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/payouts"),
    },
    {
      href: "/team",
      label: "Team",
      icon: <Users className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/team"),
    },
    {
      href: "/health",
      label: "Health",
      icon: <Activity className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/health"),
    },
    {
      href: "/audit-log",
      label: "Audit log",
      icon: <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/audit-log"),
    },
  ];

  return (
    <AppShell
      brandName="Platform Admin"
      navItems={navItems}
      userName={userName}
      LinkComponent={Link}
      onLogout={() => signOut({ callbackUrl: "/login" })}
    >
      {children}
    </AppShell>
  );
}
