import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

export async function POST(
  _request: Request,
  context: { params: Promise<{ jobId: string }> }
) {
  const guard = await requireSchoolApiRole(["school_admin"]);
  if (!guard.ok) return guard.response;

  const { jobId } = await context.params;
  const db = createSchoolDb();
  const [job] = await db
    .select()
    .from(schoolSchema.importJobs)
    .where(eq(schoolSchema.importJobs.id, jobId))
    .limit(1);

  if (!job) {
    return NextResponse.json({ error: "Import job not found" }, { status: 404 });
  }

  if (job.status === "rolled_back") {
    return NextResponse.json(
      { error: "This import was already rolled back." },
      { status: 400 }
    );
  }

  if (job.rollbackExpiresAt && new Date() > job.rollbackExpiresAt) {
    return NextResponse.json(
      { error: "Rollback window (7 days) has expired." },
      { status: 400 }
    );
  }

  const ids = job.createdStudentIds || [];
  for (let i = 0; i < ids.length; i += 200) {
    const batch = ids.slice(i, i + 200);
    await db
      .delete(schoolSchema.students)
      .where(inArray(schoolSchema.students.id, batch));
  }

  await db
    .update(schoolSchema.importJobs)
    .set({
      status: "rolled_back",
      rolledBackAt: new Date(),
      pinSheetData: null,
    })
    .where(eq(schoolSchema.importJobs.id, jobId));

  await db.insert(schoolSchema.auditLogs).values({
    actorId: guard.session.user.id,
    actorRole: guard.session.user.role,
    action: "students.bulk_import.rolled_back",
    targetType: "import_job",
    targetId: jobId,
    details: { removedStudents: ids.length },
  });

  return NextResponse.json({ ok: true, removedCount: ids.length });
}
