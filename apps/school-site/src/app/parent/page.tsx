import Link from "next/link";
import { eq } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
  ResponsiveTable,
} from "@sms/ui";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { getStudentPortalData } from "@/lib/portal-data";
import { StudentParentShell } from "@/components/student-parent-shell";
import { TrendChart } from "@/components/trend-chart";

export default async function ParentPortalPage({
  searchParams,
}: {
  searchParams: Promise<{ child?: string }>;
}) {
  const session = await requireSchoolRole(["parent"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();
  const params = await searchParams;

  const linkedChildren = await db
    .select({
      studentId: schoolSchema.students.id,
      firstName: schoolSchema.students.firstName,
      lastName: schoolSchema.students.lastName,
    })
    .from(schoolSchema.parentStudents)
    .innerJoin(
      schoolSchema.students,
      eq(schoolSchema.parentStudents.studentId, schoolSchema.students.id)
    )
    .where(eq(schoolSchema.parentStudents.parentUserId, session.user.id));

  if (linkedChildren.length === 0) {
    return (
      <StudentParentShell
        mode="parent"
        schoolName={profile.name}
        userName={session.user.name || "Parent"}
      >
        <PageHeader
          title="Parent portal"
          description="No children are linked to your account yet. Contact the school office."
        />
      </StudentParentShell>
    );
  }

  // Server-side ownership check: only allow selecting a child linked to this parent
  const activeChild =
    linkedChildren.find((c) => c.studentId === params.child) ??
    linkedChildren[0];
  const data = await getStudentPortalData(db, activeChild.studentId);

  const chartPoints = (data?.recentScores || [])
    .slice()
    .reverse()
    .map((s) => ({ label: s.title, value: s.pct }));

  return (
    <StudentParentShell
      mode="parent"
      schoolName={profile.name}
      userName={session.user.name || "Parent"}
    >
      <div className="space-y-5 sm:space-y-6">
        {/* Parent Hero Banner */}
        <section className="rounded-xl bg-[var(--primary)] text-white p-5 sm:p-7 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-block rounded-full border border-[var(--accent)]/50 bg-[var(--accent)]/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                Parent Portal
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {activeChild.firstName} {activeChild.lastName}
              </h1>
              <p className="text-sm text-white/80">
                {data ? `${data.className} · ${data.termName}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href={`/parent/results?child=${activeChild.studentId}`}
                className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[#0a2b3d] shadow-sm transition-transform hover:-translate-y-0.5"
              >
                Term results
              </Link>
              <Link
                href="/parent/scores"
                className="inline-flex items-center justify-center rounded-full border border-white/40 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white hover:text-[#0a2b3d] transition-colors"
              >
                All scores
              </Link>
            </div>
          </div>

          {linkedChildren.length > 1 ? (
            <div className="mt-4 pt-4 border-t border-white/15 flex flex-wrap gap-2">
              {linkedChildren.map((child) => {
                const isActive = child.studentId === activeChild.studentId;
                return (
                  <Link
                    key={child.studentId}
                    href={`/parent?child=${child.studentId}`}
                    className={
                      isActive
                        ? "rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[#0a2b3d]"
                        : "rounded-full border border-white/35 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                    }
                  >
                    {child.firstName} {child.lastName}
                  </Link>
                );
              })}
            </div>
          ) : null}
        </section>

        {data ? (
          <>
            {/* Mobile-first 2x2 Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <Link href="/parent/scores" className="block group">
                <Card className="h-full border-t-4 border-t-[var(--accent)] transition-shadow group-hover:shadow-md">
                  <CardHeader className="p-4 pb-2">
                    <CardDescription className="text-xs">Recent scores</CardDescription>
                    <CardTitle className="text-2xl font-bold tabular-nums">
                      {data.recentScores.length}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-3 pt-0 text-xs font-semibold text-[var(--primary)]">
                    View scores →
                  </CardContent>
                </Card>
              </Link>

              <Card className="h-full border-t-4 border-t-[#2F8F5B]">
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

              <Card className="h-full border-t-4 border-t-[#1A8FCB]">
                <CardHeader className="p-4 pb-2">
                  <CardDescription className="text-xs">Homework</CardDescription>
                  <CardTitle className="text-2xl font-bold tabular-nums">
                    {data.homework.length}
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-3 pt-0 text-xs text-[var(--foreground-muted)]">
                  Active tasks
                </CardContent>
              </Card>

              <Link href={`/parent/results?child=${activeChild.studentId}`} className="block group">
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

            <Card id="scores">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-lg">Latest scores</CardTitle>
                <Link
                  href="/parent/scores"
                  className="text-sm font-semibold text-[var(--primary)] hover:underline"
                >
                  View all
                </Link>
              </CardHeader>
              <CardContent className="pt-3">
                {data.recentScores.length === 0 ? (
                  <p className="text-sm text-[var(--foreground-muted)]">
                    No scores posted yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border)]">
                    {data.recentScores.slice(0, 6).map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 py-2.5 text-sm sm:text-base"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold">{s.subject}</span>
                          <span className="ml-2 text-xs sm:text-sm text-[var(--foreground-muted)]">
                            {s.title}
                          </span>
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

            {data.homework.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Homework assignments</CardTitle>
                  <CardDescription>
                    Recent homework given to {activeChild.firstName}&apos;s class.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-3">
                  <div className="divide-y divide-[var(--border)]">
                    {data.homework.map((hw) => (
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
                </CardContent>
              </Card>
            ) : null}

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">How is {activeChild.firstName} doing</CardTitle>
                <CardDescription>
                  Term score trend and subject running averages.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4 space-y-6">
                <TrendChart points={chartPoints} />
                {data.subjectAverages.length > 0 ? (
                  <ResponsiveTable
                    data={data.subjectAverages}
                    getRowKey={(r) => r.subjectId}
                    columns={[
                      { key: "sub", header: "Subject", render: (r) => r.subject },
                      {
                        key: "count",
                        header: "Assessments",
                        numeric: true,
                        render: (r) => r.assessmentCount,
                      },
                      {
                        key: "avg",
                        header: "Average",
                        numeric: true,
                        render: (r) => `${r.averagePct}%`,
                      },
                    ]}
                  />
                ) : null}
              </CardContent>
            </Card>

            <Card id="notices">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-lg">Notices</CardTitle>
                <Link
                  href="/parent/notices"
                  className="text-sm font-semibold text-[var(--primary)] hover:underline"
                >
                  All notices
                </Link>
              </CardHeader>
              <CardContent className="pt-3 space-y-2">
                {data.notices.length === 0 ? (
                  <p className="text-sm text-[var(--foreground-muted)]">
                    No notices yet.
                  </p>
                ) : (
                  data.notices.map((n) => (
                    <div key={n.id}>
                      <div className="font-semibold">{n.title}</div>
                      <p className="text-sm text-[var(--foreground-muted)]">
                        {n.body}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">End of term results</CardTitle>
                <CardDescription>
                  {data.resultStatus === "not_published" && "Not yet available."}
                  {data.resultStatus === "ready_to_view" &&
                    "Ready to view and download."}
                  {data.resultStatus === "pay_to_view" &&
                    `Pay ${data.currency} ${data.feeGhs} to unlock and view.`}
                  {data.resultStatus === "awaiting_settlement" &&
                    "Awaiting school settlement."}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <Link href={`/parent/results?child=${activeChild.studentId}`}>
                  <Button>
                    {data.resultStatus === "pay_to_view"
                      ? `Pay ${data.currency} ${data.feeGhs} to view`
                      : "Open results"}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>
    </StudentParentShell>
  );
}
