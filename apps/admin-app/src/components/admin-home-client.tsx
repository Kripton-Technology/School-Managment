"use client";

import * as React from "react";
import Link from "next/link";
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
import {
  AppShell,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  ResponsiveTable,
  useToast,
} from "@sms/ui";

interface SampleSchoolRow {
  id: string;
  name: string;
  mode: string;
  students: number;
  collected: string;
  status: "Setting up" | "Live";
}

const sampleSchools: SampleSchoolRow[] = [
  {
    id: "1",
    name: "Sample Basic School",
    mode: "Platform collected",
    students: 0,
    collected: "GHS 0.00",
    status: "Setting up",
  },
];

export interface AdminHomeClientProps {
  userName: string;
  userRole: string;
  totpEnabled: boolean;
  dbConfigured: boolean;
}

export function AdminHomeClient({
  userName,
  userRole,
  totpEnabled,
  dbConfigured,
}: AdminHomeClientProps) {
  const { toast } = useToast();

  const navItems = [
    {
      href: "/",
      label: "Home",
      icon: <Home className="h-5 w-5" strokeWidth={1.75} />,
      active: true,
    },
    {
      href: "/schools",
      label: "Schools",
      icon: <Building2 className="h-5 w-5" strokeWidth={1.75} />,
    },
    {
      href: "/payments",
      label: "Payments",
      icon: <CreditCard className="h-5 w-5" strokeWidth={1.75} />,
    },
    {
      href: "/payouts",
      label: "Payouts",
      icon: <FileCheck className="h-5 w-5" strokeWidth={1.75} />,
    },
    {
      href: "/team",
      label: "Team",
      icon: <Users className="h-5 w-5" strokeWidth={1.75} />,
    },
    {
      href: "/health",
      label: "Health",
      icon: <Activity className="h-5 w-5" strokeWidth={1.75} />,
    },
    {
      href: "/audit-log",
      label: "Audit log",
      icon: <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />,
    },
  ];

  return (
    <AppShell
      brandName="Platform Admin"
      navItems={navItems}
      userName={`${userName} (${userRole})`}
      LinkComponent={Link}
      onLogout={() => signOut({ callbackUrl: "/login" })}
    >
      <PageHeader
        title="Platform overview"
        description="Manage schools, payments, and platform security."
        action={
          <Link href="/schools/new">
            <Button>Add school</Button>
          </Link>
        }
      />

      <div className="space-y-6">
        {!dbConfigured ? (
          <Card>
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-base font-semibold text-[var(--foreground)]">
                  Preview mode (no database connected)
                </p>
                <p className="text-sm text-[var(--foreground-muted)]">
                  Set ADMIN_DATABASE_URL in .env.local to enforce live login and 2FA.
                </p>
              </div>
              <Link href="/login">
                <Button variant="secondary" size="sm">
                  View login page
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : null}

        {!totpEnabled ? (
          <Card>
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-base font-semibold text-[var(--foreground)]">
                  Two-factor authentication is not enabled
                </p>
                <p className="text-sm text-[var(--foreground-muted)]">
                  Protect your admin account with an authenticator app.
                </p>
              </div>
              <Link href="/security/2fa">
                <Button variant="secondary" size="sm">
                  Enable 2FA
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader>
              <CardDescription>Collected this term</CardDescription>
              <CardTitle className="text-2xl tabular-nums">GHS 0.00</CardTitle>
            </CardHeader>
            <CardContent />
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Owed by schools</CardDescription>
              <CardTitle className="text-2xl tabular-nums">GHS 0.00</CardTitle>
            </CardHeader>
            <CardContent />
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Paid out</CardDescription>
              <CardTitle className="text-2xl tabular-nums">GHS 0.00</CardTitle>
            </CardHeader>
            <CardContent />
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Schools</CardTitle>
            <CardDescription>
              Each school runs in its own isolated Neon database.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <ResponsiveTable
              data={sampleSchools}
              getRowKey={(row) => row.id}
              columns={[
                {
                  key: "name",
                  header: "School",
                  render: (row) => row.name,
                },
                {
                  key: "mode",
                  header: "Collection mode",
                  render: (row) => row.mode,
                },
                {
                  key: "students",
                  header: "Students",
                  numeric: true,
                  render: (row) => row.students,
                },
                {
                  key: "collected",
                  header: "Collected",
                  numeric: true,
                  render: (row) => row.collected,
                },
                {
                  key: "status",
                  header: "Status",
                  render: (row) => (
                    <Badge
                      variant={row.status === "Live" ? "success" : "neutral"}
                    >
                      {row.status}
                    </Badge>
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>

        <EmptyState
          message="School onboarding wizard will be added in Stage 4."
          action={
            <Link href="/security/2fa">
              <Button variant="secondary">Manage 2FA</Button>
            </Link>
          }
        />
      </div>
    </AppShell>
  );
}
