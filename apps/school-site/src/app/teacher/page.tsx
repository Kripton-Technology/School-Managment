import Link from "next/link";
import { asc, eq } from "drizzle-orm";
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
import { TeacherShell } from "@/components/teacher-shell";

export default async function TeacherPortalPage() {
  const session = await requireSchoolRole(["teacher", "class_teacher"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const classes = await db
    .select({ id: schoolSchema.classes.id, name: schoolSchema.classes.name })
    .from(schoolSchema.classes)
    .orderBy(asc(schoolSchema.classes.name))
    .limit(10);

  const todayStr = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayAtt = await db
    .select({ classId: schoolSchema.attendanceRecords.classId })
    .from(schoolSchema.attendanceRecords)
    .where(eq(schoolSchema.attendanceRecords.date, todayIso));
  const classesWithAtt = new Set(todayAtt.map((a) => a.classId)).size;

  return (
    <TeacherShell
      schoolName={profile.name}
      userName={session.user.name || "Teacher"}
    >
      <PageHeader
        title={`Good day, ${session.user.name || "Teacher"}`}
        description={`${todayStr} · Attendance taken for ${classesWithAtt} of ${classes.length} classes today.`}
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s classes</CardTitle>
            <CardDescription>
              Take attendance or jump straight to score entry.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {classes.length === 0 ? (
              <p className="text-sm text-[var(--foreground-muted)]">
                No classes configured yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {classes.map((cls) => (
                  <div
                    key={cls.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-3"
                  >
                    <span className="font-semibold text-[var(--foreground)]">
                      {cls.name}
                    </span>
                    <div className="flex gap-2">
                      <Link href="/teacher/attendance">
                        <Button variant="secondary" size="sm">
                          Enter attendance
                        </Button>
                      </Link>
                      <Link href="/teacher/scores">
                        <Button size="sm">Enter scores</Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </TeacherShell>
  );
}
