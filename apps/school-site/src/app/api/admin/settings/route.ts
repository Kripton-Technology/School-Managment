import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const settingsSchema = z
  .object({
    classScoreWeight: z.number().int().min(0).max(100),
    examScoreWeight: z.number().int().min(0).max(100),
    showClassTests: z.boolean(),
    showClassAverage: z.boolean(),
    showPositionTrend: z.boolean(),
    scoreEditWindowHours: z.number().int().min(1).max(720),
  })
  .refine((d) => d.classScoreWeight + d.examScoreWeight === 100, {
    message: "Class score weight and exam weight must total 100%",
  });

export async function PUT(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings" },
      { status: 400 }
    );
  }

  const db = createSchoolDb();
  const [existing] = await db.select().from(schoolSchema.schoolSettings).limit(1);

  if (existing) {
    await db
      .update(schoolSchema.schoolSettings)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(schoolSchema.schoolSettings.id, existing.id));
  } else {
    await db.insert(schoolSchema.schoolSettings).values(parsed.data);
  }

  return NextResponse.json({ ok: true });
}
