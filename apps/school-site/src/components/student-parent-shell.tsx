"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Award, BookOpen, Calendar, FileText, Home, Megaphone } from "lucide-react";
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
  const pathname = usePathname();

  const navItems =
    mode === "student"
      ? [
          {
            href: "/student",
            label: "Home",
            icon: <Home className="h-5 w-5" strokeWidth={1.75} />,
            active: pathname === "/student",
          },
          {
            href: "/student/scores",
            label: "Scores",
            icon: <BookOpen className="h-5 w-5" strokeWidth={1.75} />,
            active: pathname.startsWith("/student/scores"),
          },
          {
            href: "/student/homework",
            label: "Homework",
            icon: <FileText className="h-5 w-5" strokeWidth={1.75} />,
            active: pathname.startsWith("/student/homework"),
          },
          {
            href: "/timetable",
            label: "Timetable",
            icon: <Calendar className="h-5 w-5" strokeWidth={1.75} />,
            active: pathname.startsWith("/timetable"),
          },
          {
            href: "/student/results",
            label: "Results",
            icon: <Award className="h-5 w-5" strokeWidth={1.75} />,
            active: pathname.startsWith("/student/results"),
          },
        ]
      : [
          {
            href: "/parent",
            label: "Home",
            icon: <Home className="h-5 w-5" strokeWidth={1.75} />,
            active: pathname === "/parent",
          },
          {
            href: "/parent/scores",
            label: "Scores",
            icon: <BookOpen className="h-5 w-5" strokeWidth={1.75} />,
            active: pathname.startsWith("/parent/scores"),
          },
          {
            href: "/parent/notices",
            label: "Notices",
            icon: <Megaphone className="h-5 w-5" strokeWidth={1.75} />,
            active: pathname.startsWith("/parent/notices"),
          },
          {
            href: "/parent/results",
            label: "Results",
            icon: <Award className="h-5 w-5" strokeWidth={1.75} />,
            active: pathname.startsWith("/parent/results"),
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
