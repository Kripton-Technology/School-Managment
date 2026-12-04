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
      <PageHeader
        title="Parent portal"
        description={
          data ? `${activeChild.firstName} ${activeChild.lastName} · ${data.className}` : ""
        }
      />

      <div className="space-y-6">
        {linkedChildren.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            {linkedChildren.map((child) => (
              <Link key={child.studentId} href={`/parent?child=${child.studentId}`}>
                <Button
                  size="sm"
                  variant={
                    child.studentId === activeChild.studentId
                      ? "primary"
                      : "secondary"
                  }
                >
                  {child.firstName} {child.lastName}
                </Button>
              </Link>
            ))}
          </div>
        ) : null}

        {data ? (
          <>
            <Card id="scores">
              <CardHeader>
                <CardTitle>Latest scores</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                {data.recentScores.length === 0 ? (
                  <p className="text-sm text-[var(--foreground-muted)]">
                    No scores posted yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border)]">
                    {data.recentScores.slice(0, 6).map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between py-2.5 text-base"
                      >
                        <div>
                          <span className="font-semibold">{s.subject}</span>
                          <span className="ml-2 text-sm text-[var(--foreground-muted)]">
                            {s.title}
                          </span>
                        </div>
                        <div className="tabular-nums font-semibold">
                          {s.mark} / {s.maxMark} ({s.pct}%)
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>How is {activeChild.firstName} doing</CardTitle>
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

            <Card id="attendance">
              <CardHeader>
                <CardTitle>Attendance</CardTitle>
              </CardHeader>
              <CardContent className="pt-3 text-base">
                Present {data.attendance.present} of {data.attendance.total} days
                recorded this term.
              </CardContent>
            </Card>

            <Card id="notices">
              <CardHeader>
                <CardTitle>Notices</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-2">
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
                <CardTitle>End of term results</CardTitle>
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
