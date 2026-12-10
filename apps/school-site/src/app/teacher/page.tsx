import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
} from "@sms/ui";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { getTeacherAssignments } from "@/lib/teacher-assignments";
import { TeacherShell } from "@/components/teacher-shell";

export default async function TeacherPortalPage() {
  const session = await requireSchoolRole(["teacher", "class_teacher"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const assignments = await getTeacherAssignments(
    db,
    session.user.id,
    session.user.role
  );

  const todayStr = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const todayIso = new Date().toISOString().slice(0, 10);

  const classIds = assignments.classes.map((c) => c.id);
  const [todayAtt, recentAssessments, recentHomework] = await Promise.all([
    classIds.length > 0
      ? db
          .select({ classId: schoolSchema.attendanceRecords.classId })
          .from(schoolSchema.attendanceRecords)
          .where(
            and(
              inArray(schoolSchema.attendanceRecords.classId, classIds),
              eq(schoolSchema.attendanceRecords.date, todayIso)
            )
          )
      : Promise.resolve([]),
    db
      .select()
      .from(schoolSchema.assessments)
      .where(eq(schoolSchema.assessments.teacherId, session.user.id))
      .orderBy(desc(schoolSchema.assessments.date))
      .limit(10),
    db
      .select()
      .from(schoolSchema.homeworkAssignments)
      .where(eq(schoolSchema.homeworkAssignments.teacherId, session.user.id))
      .orderBy(desc(schoolSchema.homeworkAssignments.dueDate))
      .limit(4),
  ]);

  const classesWithAtt = new Set(todayAtt.map((a) => a.classId)).size;
  const classMap = new Map(assignments.classes.map((c) => [c.id, c.name]));
  const subjectMap = new Map(assignments.subjects.map((s) => [s.id, s.name]));

  // Find pending assessments with missing scores
  const assessIds = recentAssessments.map((a) => a.id);
  const [studentsInClasses, existingScores] = await Promise.all([
    classIds.length > 0
      ? db
          .select({
            id: schoolSchema.students.id,
            classId: schoolSchema.students.classId,
          })
          .from(schoolSchema.students)
          .where(
            and(
              inArray(schoolSchema.students.classId, classIds),
              eq(schoolSchema.students.isActive, true)
            )
          )
      : Promise.resolve([]),
    assessIds.length > 0
      ? db
          .select({ assessmentId: schoolSchema.scores.assessmentId })
          .from(schoolSchema.scores)
          .where(inArray(schoolSchema.scores.assessmentId, assessIds))
      : Promise.resolve([]),
  ]);

  const pendingAssessments = recentAssessments
    .map((a) => {
      const totalInClass = studentsInClasses.filter(
        (s) => s.classId === a.classId
      ).length;
      const entered = existingScores.filter(
        (s) => s.assessmentId === a.id
      ).length;
      const missing = Math.max(0, totalInClass - entered);
      return { ...a, missing };
    })
    .filter((a) => a.missing > 0);

  return (
    <TeacherShell
      schoolName={profile.name}
      userName={session.user.name || "Teacher"}
    >
      <div className="space-y-5 sm:space-y-6">
        {/* Teacher Hero Summary */}
        <section className="rounded-xl bg-[var(--primary)] text-white p-5 sm:p-7 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-block rounded-full border border-[var(--accent)]/50 bg-[var(--accent)]/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                Teacher Workspace
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Good day, {session.user.name || "Teacher"}
              </h1>
              <p className="text-sm text-white/80">
                {todayStr} · Attendance taken for {classesWithAtt} of{" "}
                {assignments.classes.length} classes today.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/teacher/attendance"
                className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[#0a2b3d] shadow-sm transition-transform hover:-translate-y-0.5"
              >
                Take attendance
              </Link>
              <Link
                href="/teacher/homework"
                className="inline-flex items-center justify-center rounded-full border border-white/40 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white hover:text-[#0a2b3d] transition-colors"
              >
                Homework
              </Link>
            </div>
          </div>
        </section>

        {/* Mobile-first 2x2 Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <Card className="border-t-4 border-t-[var(--accent)]">
            <CardHeader className="p-4 pb-2">
              <CardDescription className="text-xs">Assigned classes</CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {assignments.classes.length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-t-4 border-t-[#2F8F5B]">
            <CardHeader className="p-4 pb-2">
              <CardDescription className="text-xs">Attendance today</CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {classesWithAtt}/{assignments.classes.length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-t-4 border-t-[#1A8FCB]">
            <CardHeader className="p-4 pb-2">
              <CardDescription className="text-xs">Pending scores</CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {pendingAssessments.length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-t-4 border-t-[var(--primary)]">
            <CardHeader className="p-4 pb-2">
              <CardDescription className="text-xs">Recent homework</CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {recentHomework.length}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">My assigned classes and subjects</CardTitle>
            <CardDescription>
              Assigned to you by the school administrator.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-3">
            {assignments.allocations.length === 0 &&
            assignments.classes.length === 0 ? (
              <EmptyState message="No classes or subjects have been assigned to you yet. Contact your school administrator." />
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {assignments.allocations.map((alloc) => (
                  <div
                    key={`${alloc.classId}-${alloc.subjectId}`}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-3.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[var(--foreground)]">
                        {alloc.className}
                      </span>
                      <Badge variant="neutral">{alloc.subjectName}</Badge>
                    </div>
                    <div className="grid grid-cols-2 sm:flex gap-2">
                      <Link
                        href={`/teacher/attendance?classId=${alloc.classId}`}
                        className="w-full sm:w-auto"
                      >
                        <Button variant="secondary" size="sm" className="w-full">
                          Attendance
                        </Button>
                      </Link>
                      <Link
                        href={`/teacher/scores?classId=${alloc.classId}&subjectId=${alloc.subjectId}`}
                        className="w-full sm:w-auto"
                      >
                        <Button size="sm" className="w-full">
                          Enter scores
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {recentHomework.length > 0 ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">Recent homework</CardTitle>
                <CardDescription>
                  Track student progress and mark submissions.
                </CardDescription>
              </div>
              <Link
                href="/teacher/homework"
                className="text-sm font-semibold text-[var(--primary)] hover:underline shrink-0"
              >
                Open all
              </Link>
            </CardHeader>
            <CardContent className="pt-3">
              <div className="divide-y divide-[var(--border)]">
                {recentHomework.map((hw) => (
                  <div
                    key={hw.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">
                        {hw.title}
                      </div>
                      <div className="text-xs text-[var(--foreground-muted)]">
                        {classMap.get(hw.classId) || "Class"} · Due {hw.dueDate}
                      </div>
                    </div>
                    <Link href="/teacher/homework" className="shrink-0">
                      <Button variant="secondary" size="sm">
                        Submissions
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}

        {pendingAssessments.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">To do: pending score entries</CardTitle>
              <CardDescription>
                Assessments that still have students without marks.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-3">
              <div className="divide-y divide-[var(--border)]">
                {pendingAssessments.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-3"
                  >
                    <div>
                      <span className="font-semibold">
                        {classMap.get(a.classId) || "Class"}{" "}
                        {subjectMap.get(a.subjectId) || ""} — {a.title}
                      </span>
                      <div className="text-sm text-[var(--foreground-muted)]">
                        {a.missing} students missing
                      </div>
                    </div>
                    <Link
                      href={`/teacher/scores?classId=${a.classId}&subjectId=${a.subjectId}`}
                    >
                      <Button size="sm">Enter scores</Button>
                    </Link>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </TeacherShell>
  );
}
