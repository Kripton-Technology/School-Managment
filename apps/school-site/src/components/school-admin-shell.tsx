"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Award,
  BookOpen,
  Home,
  Megaphone,
  Settings,
  UserCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@sms/ui";

export function SchoolAdminShell({
  schoolName,
  userName,
  children,
}: {
  schoolName: string;
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const navItems = [
    {
      href: "/admin",
      label: "Home",
      icon: <Home className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname === "/admin",
    },
    {
      href: "/admin/students",
      label: "Students",
      icon: <Users className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/admin/students"),
    },
    {
      href: "/admin/staff",
      label: "Staff",
      icon: <UserCheck className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/admin/staff"),
    },
    {
      href: "/admin/classes",
      label: "Classes",
      icon: <BookOpen className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/admin/classes"),
    },
    {
      href: "/admin/results",
      label: "Results",
      icon: <Award className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/admin/results"),
    },
    {
      href: "/admin/announcements",
      label: "Notices",
      icon: <Megaphone className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/admin/announcements"),
    },
    {
      href: "/admin/profile",
      label: "School page",
      icon: <Settings className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/admin/profile"),
    },
  ];

  return (
    <AppShell
      brandName={schoolName}
      navItems={navItems}
      userName={userName}
      LinkComponent={Link}
      onLogout={() => signOut({ callbackUrl: "/login" })}
    >
      {children}
    </AppShell>
  );
}
