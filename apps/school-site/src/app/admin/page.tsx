import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
} from "@sms/ui";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { SchoolAdminShell } from "@/components/school-admin-shell";

export default async function SchoolAdminPortalPage() {
  const session = await requireSchoolRole([
    "school_admin",
    "head_teacher",
    "accountant",
  ]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();
  const todayIso = new Date().toISOString().slice(0, 10);

  const [
    [studentCountRow],
    [presentTodayRow],
    [publishedClassesRow],
    [feesPaidRow],
    notices,
  ] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schoolSchema.students)
      .where(eq(schoolSchema.students.isActive, true)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schoolSchema.attendanceRecords)
      .where(
        and(
          eq(schoolSchema.attendanceRecords.date, todayIso),
          eq(schoolSchema.attendanceRecords.status, "present")
        )
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schoolSchema.classes)
      .where(eq(schoolSchema.classes.resultsPublished, true)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schoolSchema.paymentsLedger)
      .where(eq(schoolSchema.paymentsLedger.status, "success")),
    db
      .select()
      .from(schoolSchema.announcements)
      .orderBy(desc(schoolSchema.announcements.createdAt))
      .limit(5),
  ]);

  return (
    <SchoolAdminShell
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
    >
      <PageHeader
        title="School overview"
        description="Students, attendance, results, and announcements."
        action={
          <Link href="/admin/results">
            <Button>Manage results</Button>
          </Link>
        }
      />

      <div className="space-y-6">
        {/* 4 plain numbers (Part 6: no colors on numbers) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <CardDescription>Students</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {studentCountRow?.count ?? 0}
              </CardTitle>
            </CardHeader>
            <CardContent />
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Present today</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {presentTodayRow?.count ?? 0}
              </CardTitle>
            </CardHeader>
            <CardContent />
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Classes published</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {publishedClassesRow?.count ?? 0}
              </CardTitle>
            </CardHeader>
            <CardContent />
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Result fees paid</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {feesPaidRow?.count ?? 0}
              </CardTitle>
            </CardHeader>
            <CardContent />
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Quick links</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 flex flex-wrap gap-2">
            <Link href="/admin/attendance">
              <Button variant="secondary" size="sm">
                Student attendance
              </Button>
            </Link>
            <Link href="/admin/students/import">
              <Button variant="secondary" size="sm">
                Import students
              </Button>
            </Link>
            <Link href="/admin/classes">
              <Button variant="secondary" size="sm">
                Classes and subjects
              </Button>
            </Link>
            <Link href="/admin/settings">
              <Button variant="secondary" size="sm">
                Visibility and weights
              </Button>
            </Link>
            <Link href="/admin/announcements">
              <Button variant="secondary" size="sm">
                Post announcement
              </Button>
            </Link>
            <Link href="/admin/timetable">
              <Button variant="secondary" size="sm">
                Timetable
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Latest announcements</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {notices.length === 0 ? (
              <p className="text-sm text-[var(--foreground-muted)]">
                No announcements posted yet.
              </p>
            ) : (
              <div className="space-y-3">
                {notices.map((n) => (
                  <div
                    key={n.id}
                    className="border-b border-[var(--border)] pb-2 last:border-b-0"
                  >
                    <div className="font-semibold">{n.title}</div>
                    <p className="text-sm text-[var(--foreground-muted)]">
                      {n.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </SchoolAdminShell>
  );
}
