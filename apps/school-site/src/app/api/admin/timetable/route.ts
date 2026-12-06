import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import {
  createSchoolDb,
  schoolSchema,
  detectTimetableClash,
} from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const slotSchema = z.object({
  classId: z.string().uuid(),
  subjectId: z.string().uuid(),
  teacherId: z.string().uuid().optional().nullable(),
  dayOfWeek: z.number().int().min(1).max(5),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  room: z.string().optional(),
});

export async function GET() {
  const guard = await requireSchoolApiRole([
    "school_admin",
    "head_teacher",
    "teacher",
    "class_teacher",
    "student",
    "parent",
  ]);
  if (!guard.ok) return guard.response;

  const db = createSchoolDb();
  const slots = await db
    .select()
    .from(schoolSchema.timetableSlots)
    .orderBy(
      asc(schoolSchema.timetableSlots.dayOfWeek),
      asc(schoolSchema.timetableSlots.startTime)
    );

  return NextResponse.json({ slots });
}

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = slotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid timetable slot" },
      { status: 400 }
    );
  }

  const db = createSchoolDb();
  const existing = await db
    .select()
    .from(schoolSchema.timetableSlots)
    .where(eq(schoolSchema.timetableSlots.dayOfWeek, parsed.data.dayOfWeek));

  const check = detectTimetableClash(existing, parsed.data);
  if (check.clash) {
    return NextResponse.json({ error: check.reason }, { status: 409 });
  }

  const [created] = await db
    .insert(schoolSchema.timetableSlots)
    .values({
      classId: parsed.data.classId,
      subjectId: parsed.data.subjectId,
      teacherId: parsed.data.teacherId || null,
      dayOfWeek: parsed.data.dayOfWeek,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      room: parsed.data.room?.trim() || null,
    })
    .returning();

  return NextResponse.json({ slot: created }, { status: 201 });
}

export async function PUT(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const id = String(body.id || "");
  const parsed = slotSchema.safeParse(body);
  if (!id || !parsed.success) {
    return NextResponse.json(
      { error: "Invalid timetable slot update" },
      { status: 400 }
    );
  }

  const db = createSchoolDb();
  const existing = await db
    .select()
    .from(schoolSchema.timetableSlots)
    .where(eq(schoolSchema.timetableSlots.dayOfWeek, parsed.data.dayOfWeek));

  const check = detectTimetableClash(existing, { ...parsed.data, id });
  if (check.clash) {
    return NextResponse.json({ error: check.reason }, { status: 409 });
  }

  const [updated] = await db
    .update(schoolSchema.timetableSlots)
    .set({
      classId: parsed.data.classId,
      subjectId: parsed.data.subjectId,
      teacherId: parsed.data.teacherId || null,
      dayOfWeek: parsed.data.dayOfWeek,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      room: parsed.data.room?.trim() || null,
    })
    .where(eq(schoolSchema.timetableSlots.id, id))
    .returning();

  return NextResponse.json({ slot: updated });
}

export async function DELETE(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "Missing slot ID" }, { status: 400 });
  }

  const db = createSchoolDb();
  await db
    .delete(schoolSchema.timetableSlots)
    .where(eq(schoolSchema.timetableSlots.id, id));
  return NextResponse.json({ ok: true });
}
