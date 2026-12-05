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
        <Card id="scores">
          <CardHeader>
            <CardTitle>Recent scores</CardTitle>
            <CardDescription>Classwork and tests entered this term.</CardDescription>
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

        <Card id="homework">
          <CardHeader>
            <CardTitle>Homework due</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {data.homework.length === 0 ? (
              <p className="text-sm text-[var(--foreground-muted)]">
                No homework due right now.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {data.homework.map((h) => (
                  <div
                    key={h.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-2.5 text-base"
                  >
                    <div>
                      <span className="font-semibold">{h.title}</span>
                      <span className="ml-2 text-sm text-[var(--foreground-muted)]">
                        {h.subject}
                      </span>
                      {h.description ? (
                        <p className="text-xs text-[var(--foreground-muted)]">
                          {h.description}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-3">
                      {h.attachmentUrl ? (
                        <a
                          href={h.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-semibold text-[var(--primary)] underline"
                        >
                          View file
                        </a>
                      ) : null}
                      <span className="text-sm text-[var(--foreground-muted)]">
                        Due {h.dueDate}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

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
