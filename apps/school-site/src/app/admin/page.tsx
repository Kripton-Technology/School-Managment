import Link from "next/link";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@sms/ui";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { SchoolAdminShell } from "@/components/school-admin-shell";
import { SchoolToolsMenu } from "@/components/school-tools-menu";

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
    [submittedAssessmentsRow],
    [staffCountRow],
    [currentTermRow],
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
      .select({ count: sql<number>`count(*)::int` })
      .from(schoolSchema.assessments)
      .where(eq(schoolSchema.assessments.submittedForReview, true)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schoolSchema.users)
      .where(
        and(
          ne(schoolSchema.users.role, "parent"),
          eq(schoolSchema.users.isActive, true)
        )
      ),
    db
      .select({ name: schoolSchema.terms.name })
      .from(schoolSchema.terms)
      .where(eq(schoolSchema.terms.isCurrent, true))
      .limit(1),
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
      <div className="space-y-5 sm:space-y-6">
        {/* Institutional Hero Header */}
        <section className="rounded-xl bg-[var(--primary)] text-white p-5 sm:p-7 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block rounded-full border border-[var(--accent)]/50 bg-[var(--accent)]/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                  Administration
                </span>
                {currentTermRow?.name ? (
                  <span className="text-xs text-white/80">
                    {currentTermRow.name}
                  </span>
                ) : null}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {profile.name}
              </h1>
              <p className="text-sm text-white/80">
                Manage students, staff, attendance, results, and your public school page.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/admin/results"
                className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[#0a2b3d] shadow-sm transition-transform hover:-translate-y-0.5"
              >
                Manage results
              </Link>
              <Link
                href="/"
                target="_blank"
                className="inline-flex items-center justify-center rounded-full border border-white/40 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white hover:text-[#0a2b3d] transition-colors"
              >
                Live site
              </Link>
            </div>
          </div>
        </section>

        {/* Mobile-first 2x2 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Link href="/admin/students" className="block group">
            <Card className="h-full border-t-4 border-t-[var(--accent)] transition-shadow group-hover:shadow-md">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="text-xs">Active students</CardDescription>
                <CardTitle className="text-2xl sm:text-3xl font-bold tabular-nums">
                  {studentCountRow?.count ?? 0}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3 pt-0 text-xs text-[var(--foreground-muted)]">
                {staffCountRow?.count ?? 0} active staff
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/attendance" className="block group">
            <Card className="h-full border-t-4 border-t-[#2F8F5B] transition-shadow group-hover:shadow-md">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="text-xs">Present today</CardDescription>
                <CardTitle className="text-2xl sm:text-3xl font-bold tabular-nums">
                  {presentTodayRow?.count ?? 0}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3 pt-0 text-xs text-[var(--foreground-muted)]">
                Daily roll call
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/results" className="block group">
            <Card className="h-full border-t-4 border-t-[#1A8FCB] transition-shadow group-hover:shadow-md">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="text-xs">Classes published</CardDescription>
                <CardTitle className="text-2xl sm:text-3xl font-bold tabular-nums">
                  {publishedClassesRow?.count ?? 0}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3 pt-0 text-xs text-[var(--foreground-muted)]">
                {submittedAssessmentsRow?.count ?? 0} submitted for review
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/results" className="block group">
            <Card className="h-full border-t-4 border-t-[var(--primary)] transition-shadow group-hover:shadow-md">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="text-xs">Result fees paid</CardDescription>
                <CardTitle className="text-2xl sm:text-3xl font-bold tabular-nums">
                  {feesPaidRow?.count ?? 0}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3 pt-0 text-xs text-[var(--foreground-muted)]">
                Verified payments
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Phone-Friendly Quick Actions */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Quick actions</CardTitle>
            <CardDescription>
              Jump directly to common school administration tasks.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-3 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <SchoolToolsMenu />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              <Link
                href="/admin/students"
                className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-center text-sm font-semibold text-[var(--foreground)] hover:border-[var(--primary)] transition-colors"
              >
                Students &amp; PINs
              </Link>
              <Link
                href="/admin/students/import"
                className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-center text-sm font-semibold text-[var(--foreground)] hover:border-[var(--primary)] transition-colors"
              >
                Import Excel
              </Link>
              <Link
                href="/admin/staff"
                className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-center text-sm font-semibold text-[var(--foreground)] hover:border-[var(--primary)] transition-colors"
              >
                Staff &amp; classes
              </Link>
              <Link
                href="/admin/announcements"
                className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-center text-sm font-semibold text-[var(--foreground)] hover:border-[var(--primary)] transition-colors"
              >
                Notices
              </Link>
              <Link
                href="/admin/profile"
                className="col-span-2 sm:col-span-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-center text-sm font-semibold text-[var(--foreground)] hover:border-[var(--primary)] transition-colors"
              >
                Theme &amp; page
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg">Latest announcements</CardTitle>
              <CardDescription>Recent school-wide notices.</CardDescription>
            </div>
            <Link
              href="/admin/announcements"
              className="text-sm font-semibold text-[var(--primary)] hover:underline shrink-0"
            >
              Manage
            </Link>
          </CardHeader>
          <CardContent className="pt-3">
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
