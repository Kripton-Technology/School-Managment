import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const submitSchema = z.object({
  assignmentId: z.string().uuid(),
  note: z.string().max(1000).optional().default(""),
});

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole(["student"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
  }

  const db = createSchoolDb();
  await db
    .insert(schoolSchema.homeworkSubmissions)
    .values({
      assignmentId: parsed.data.assignmentId,
      studentId: guard.session.user.id,
      note: parsed.data.note.trim() || "Submitted",
    })
    .onConflictDoUpdate({
      target: [
        schoolSchema.homeworkSubmissions.assignmentId,
        schoolSchema.homeworkSubmissions.studentId,
      ],
      set: {
        note: parsed.data.note.trim() || "Submitted",
        submittedAt: new Date(),
      },
    });

  return NextResponse.json({ ok: true });
}
