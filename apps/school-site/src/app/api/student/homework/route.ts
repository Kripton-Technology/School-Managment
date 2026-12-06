import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const markWorkingSchema = z.object({
  assignmentId: z.string().uuid(),
});

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole(["student"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = markWorkingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const db = createSchoolDb();
  const [existing] = await db
    .select({ note: schoolSchema.homeworkSubmissions.note })
    .from(schoolSchema.homeworkSubmissions)
    .where(
      and(
        eq(schoolSchema.homeworkSubmissions.assignmentId, parsed.data.assignmentId),
        eq(schoolSchema.homeworkSubmissions.studentId, guard.session.user.id)
      )
    )
    .limit(1);

  if (existing?.note === "submitted") {
    return NextResponse.json({ ok: true, status: "submitted" });
  }

  await db
    .insert(schoolSchema.homeworkSubmissions)
    .values({
      assignmentId: parsed.data.assignmentId,
      studentId: guard.session.user.id,
      note: "working",
    })
    .onConflictDoUpdate({
      target: [
        schoolSchema.homeworkSubmissions.assignmentId,
        schoolSchema.homeworkSubmissions.studentId,
      ],
      set: {
        note: "working",
        submittedAt: new Date(),
      },
    });

  return NextResponse.json({ ok: true, status: "working" });
}
