"use client";

import * as React from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import {
  Award,
  BookOpen,
  Calendar,
  FileText,
  Home,
  Megaphone,
  Settings,
  Users,
} from "lucide-react";
import { AppShell, Card, CardContent, PageHeader } from "@sms/ui";
import type { SchoolRole } from "@sms/shared";

function getNavForRole(role: SchoolRole) {
  switch (role) {
    case "school_admin":
    case "head_teacher":
    case "accountant":
      return [
        { href: "/admin", label: "Home", icon: <Home className="h-5 w-5" strokeWidth={1.75} />, active: true },
        { href: "/admin/students", label: "Students", icon: <Users className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "/admin/staff", label: "Staff", icon: <Users className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "/admin/classes", label: "Classes", icon: <BookOpen className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "/admin/results", label: "Results", icon: <Award className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "/admin/announcements", label: "Notices", icon: <Megaphone className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "/admin/profile", label: "School page", icon: <Settings className="h-5 w-5" strokeWidth={1.75} /> },
      ];
    case "teacher":
    case "class_teacher":
      return [
        { href: "/teacher", label: "Home", icon: <Home className="h-5 w-5" strokeWidth={1.75} />, active: true },
        { href: "#classes", label: "My classes", icon: <BookOpen className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "#attendance", label: "Attendance", icon: <Users className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "#scores", label: "Enter scores", icon: <FileText className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "#timetable", label: "Timetable", icon: <Calendar className="h-5 w-5" strokeWidth={1.75} /> },
      ];
    case "parent":
      return [
        { href: "/parent", label: "Home", icon: <Home className="h-5 w-5" strokeWidth={1.75} />, active: true },
        { href: "#scores", label: "Scores", icon: <BookOpen className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "#attendance", label: "Attendance", icon: <Users className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "#notices", label: "Notices", icon: <Megaphone className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "#results", label: "Results", icon: <Award className="h-5 w-5" strokeWidth={1.75} /> },
      ];
    case "student":
      return [
        { href: "/student", label: "Home", icon: <Home className="h-5 w-5" strokeWidth={1.75} />, active: true },
        { href: "#scores", label: "Scores", icon: <BookOpen className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "#homework", label: "Homework", icon: <FileText className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "#timetable", label: "Timetable", icon: <Calendar className="h-5 w-5" strokeWidth={1.75} /> },
        { href: "#results", label: "Results", icon: <Award className="h-5 w-5" strokeWidth={1.75} /> },
      ];
  }
}

export function PortalShell({
  schoolName,
  userName,
  role,
  title,
  description,
}: {
  schoolName: string;
  userName: string;
  role: SchoolRole;
  title: string;
  description: string;
}) {
  return (
    <AppShell
      brandName={schoolName}
      navItems={getNavForRole(role)}
      userName={userName}
      LinkComponent={Link}
      onLogout={() => signOut({ callbackUrl: "/login" })}
    >
      <PageHeader title={title} description={description} />
      <Card>
        <CardContent className="p-6">
          <p className="text-base text-[var(--foreground-muted)]">
            Signed in as <strong className="font-semibold text-[var(--foreground)]">{userName}</strong> ({role.replace("_", " ")}).
            Role-based access control is active. Portal features will be added in Stages 5 to 12.
          </p>
        </CardContent>
      </Card>
    </AppShell>
  );
}
