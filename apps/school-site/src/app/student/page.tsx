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
      <PageHeader
        title={`Hello, ${data.student.firstName}`}
        description={`${data.className} · ${data.termName}`}
      />

      <div className="space-y-6">
        {/* Quick Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader>
              <CardDescription>Recent scores</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {data.recentScores.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              <Link href="/student/scores">
                <Button variant="secondary" size="sm">
                  View all scores
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Homework due</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {data.homework.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              <Link href="/student/homework">
                <Button variant="secondary" size="sm">
                  Open homework
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Attendance this term</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {data.attendance.present} / {data.attendance.total}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              <span className="text-xs text-[var(--foreground-muted)]">
                Days present
              </span>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Notices</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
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
            <CardTitle>End of term results</CardTitle>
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
