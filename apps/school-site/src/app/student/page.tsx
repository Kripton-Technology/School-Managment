import Link from "next/link";
import { createSchoolDb } from "@sms/shared";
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
import { getStudentPortalData } from "@/lib/portal-data";
import { StudentParentShell } from "@/components/student-parent-shell";

export default async function StudentPortalPage() {
  const session = await requireSchoolRole(["student"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();
  const data = await getStudentPortalData(db, session.user.id);

  if (!data) {
    return (
      <StudentParentShell
        mode="student"
        schoolName={profile.name}
        userName={session.user.name || "Student"}
      >
        <PageHeader title="Student portal" description="Student record not found." />
      </StudentParentShell>
    );
  }

  return (
    <StudentParentShell
      mode="student"
      schoolName={profile.name}
      userName={`${data.student.firstName} ${data.student.lastName}`}
    >
      <div className="space-y-5 sm:space-y-6">
        {/* Student Hero Banner */}
        <section className="rounded-xl bg-[var(--primary)] text-white p-5 sm:p-7 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-block rounded-full border border-[var(--accent)]/50 bg-[var(--accent)]/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                Student Portal
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Hello, {data.student.firstName}
              </h1>
              <p className="text-sm text-white/80">
                {data.className} · {data.termName}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/student/homework"
                className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[#0a2b3d] shadow-sm transition-transform hover:-translate-y-0.5"
              >
                My homework
              </Link>
              <Link
                href="/timetable"
                className="inline-flex items-center justify-center rounded-full border border-white/40 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white hover:text-[#0a2b3d] transition-colors"
              >
                Timetable
              </Link>
            </div>
          </div>
        </section>

        {/* Mobile-first 2x2 Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Link href="/student/scores" className="block group">
            <Card className="h-full border-t-4 border-t-[var(--accent)] transition-shadow group-hover:shadow-md">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="text-xs">Recent scores</CardDescription>
                <CardTitle className="text-2xl font-bold tabular-nums">
                  {data.recentScores.length}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3 pt-0 text-xs font-semibold text-[var(--primary)]">
                View all →
              </CardContent>
            </Card>
          </Link>

          <Link href="/student/homework" className="block group">
            <Card className="h-full border-t-4 border-t-[#2F8F5B] transition-shadow group-hover:shadow-md">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="text-xs">Homework due</CardDescription>
                <CardTitle className="text-2xl font-bold tabular-nums">
                  {data.homework.length}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3 pt-0 text-xs font-semibold text-[#1e633e]">
                Open tasks →
              </CardContent>
            </Card>
          </Link>

          <Card className="h-full border-t-4 border-t-[#1A8FCB]">
            <CardHeader className="p-4 pb-2">
              <CardDescription className="text-xs">Attendance</CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {data.attendance.present}/{data.attendance.total}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3 pt-0 text-xs text-[var(--foreground-muted)]">
              Days present
            </CardContent>
          </Card>

          <Link href="/student/results" className="block group">
            <Card className="h-full border-t-4 border-t-[var(--primary)] transition-shadow group-hover:shadow-md">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="text-xs">Term results</CardDescription>
                <CardTitle className="text-base sm:text-lg font-bold">
                  {data.resultStatus === "ready_to_view"
                    ? "Ready"
                    : data.resultStatus === "pay_to_view"
                      ? `${data.currency} ${data.feeGhs}`
                      : "Pending"}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3 pt-0 text-xs font-semibold text-[var(--primary)]">
                Open results →
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Latest Scores & Upcoming Homework */}
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-lg">Latest scores</CardTitle>
              <Link
                href="/student/scores"
                className="text-sm font-semibold text-[var(--primary)] hover:underline"
              >
                All scores
              </Link>
            </CardHeader>
            <CardContent className="pt-3">
              {data.recentScores.length === 0 ? (
                <p className="text-sm text-[var(--foreground-muted)]">
                  No scores posted yet.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {data.recentScores.slice(0, 5).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{s.subject}</div>
                        <div className="text-xs text-[var(--foreground-muted)] truncate">
                          {s.title}
                        </div>
                      </div>
                      <div className="tabular-nums font-bold shrink-0">
                        {s.mark}/{s.maxMark} ({s.pct}%)
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-lg">Upcoming homework</CardTitle>
              <Link
                href="/student/homework"
                className="text-sm font-semibold text-[var(--primary)] hover:underline"
              >
                All homework
              </Link>
            </CardHeader>
            <CardContent className="pt-3">
              {data.homework.length === 0 ? (
                <p className="text-sm text-[var(--foreground-muted)]">
                  No homework assigned yet.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {data.homework.slice(0, 4).map((hw) => (
                    <div
                      key={hw.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{hw.title}</div>
                        <div className="text-xs text-[var(--foreground-muted)] truncate">
                          {hw.subject}
                        </div>
                      </div>
                      <div className="text-xs font-medium text-[var(--foreground-muted)] shrink-0">
                        Due {hw.dueDate}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Notices</CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            {data.notices.length === 0 ? (
              <p className="text-sm text-[var(--foreground-muted)]">
                No notices yet.
              </p>
            ) : (
              <div className="space-y-3">
                {data.notices.map((n) => (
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

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">End of term results</CardTitle>
            <CardDescription>
              {data.resultStatus === "not_published" &&
                "Not yet available. Your head teacher has not published term results."}
              {data.resultStatus === "ready_to_view" &&
                "Ready to view and print."}
              {data.resultStatus === "pay_to_view" &&
                `Pay ${data.currency} ${data.feeGhs} to view your official report card.`}
              {data.resultStatus === "awaiting_settlement" &&
                "Results will open once the school completes settlement."}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <Link href="/student/results">
              <Button>
                {data.resultStatus === "pay_to_view"
                  ? `Pay ${data.currency} ${data.feeGhs} to view`
                  : "Open results"}
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </StudentParentShell>
  );
}
