"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { BookOpen, Calendar, FileText, Home, Users } from "lucide-react";
import { AppShell } from "@sms/ui";

export function TeacherShell({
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
      href: "/teacher",
      label: "Home",
      icon: <Home className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname === "/teacher",
    },
    {
      href: "/teacher/attendance",
      label: "Attendance",
      icon: <Users className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/teacher/attendance"),
    },
    {
      href: "/teacher/scores",
      label: "Enter scores",
      icon: <FileText className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/teacher/scores"),
    },
    {
      href: "/teacher/homework",
      label: "Homework",
      icon: <BookOpen className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/teacher/homework"),
    },
    {
      href: "/timetable",
      label: "Timetable",
      icon: <Calendar className="h-5 w-5" strokeWidth={1.75} />,
      active: pathname.startsWith("/timetable"),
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
