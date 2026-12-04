"use client";

import * as React from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Award, BookOpen, Calendar, FileText, Home, Megaphone, Users } from "lucide-react";
import { AppShell } from "@sms/ui";

export function StudentParentShell({
  mode,
  schoolName,
  userName,
  children,
}: {
  mode: "student" | "parent";
  schoolName: string;
  userName: string;
  children: React.ReactNode;
}) {
  const navItems =
    mode === "student"
      ? [
          { href: "/student", label: "Home", icon: <Home className="h-5 w-5" strokeWidth={1.75} />, active: true },
          { href: "/student#scores", label: "Scores", icon: <BookOpen className="h-5 w-5" strokeWidth={1.75} /> },
          { href: "/student#homework", label: "Homework", icon: <FileText className="h-5 w-5" strokeWidth={1.75} /> },
          { href: "/timetable", label: "Timetable", icon: <Calendar className="h-5 w-5" strokeWidth={1.75} /> },
          { href: "/student/results", label: "Results", icon: <Award className="h-5 w-5" strokeWidth={1.75} /> },
        ]
      : [
          { href: "/parent", label: "Home", icon: <Home className="h-5 w-5" strokeWidth={1.75} />, active: true },
          { href: "/parent#scores", label: "Scores", icon: <BookOpen className="h-5 w-5" strokeWidth={1.75} /> },
          { href: "/parent#attendance", label: "Attendance", icon: <Users className="h-5 w-5" strokeWidth={1.75} /> },
          { href: "/parent#notices", label: "Notices", icon: <Megaphone className="h-5 w-5" strokeWidth={1.75} /> },
          { href: "/parent/results", label: "Results", icon: <Award className="h-5 w-5" strokeWidth={1.75} /> },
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
