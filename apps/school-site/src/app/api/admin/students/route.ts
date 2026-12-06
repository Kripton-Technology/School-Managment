import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { and, asc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import {
  createSchoolDb,
  schoolSchema,
  generateRandomPin,
  normalizeGhanaPhone,
} from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const createStudentSchema = z.object({
  studentNumber: z.string().min(2),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  gender: z.enum(["male", "female"]),
  classId: z.string().uuid(),
  guardianName: z.string().min(2),
  guardianPhone: z.string().min(9),
});

const updateStudentSchema = z.object({
  studentId: z.string().uuid(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  classId: z.string().uuid(),
  isActive: z.boolean(),
});

const resetPinSchema = z.object({
  studentId: z.string().uuid(),
  action: z
    .enum(["reset_student_pin", "reset_parent_password"])
    .optional()
    .default("reset_student_pin"),
});

export async function GET(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const classId = searchParams.get("classId")?.trim() || "";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = 25;

  const db = createSchoolDb();
  const conditions = [];
  if (q) {
    conditions.push(
      or(
        ilike(schoolSchema.students.firstName, `%${q}%`),
        ilike(schoolSchema.students.lastName, `%${q}%`),
        ilike(schoolSchema.students.studentNumber, `%${q}%`)
      )
    );
  }
  if (classId) {
    conditions.push(eq(schoolSchema.students.classId, classId));
  }

  const rows = await db
    .select({
      id: schoolSchema.students.id,
      studentNumber: schoolSchema.students.studentNumber,
      firstName: schoolSchema.students.firstName,
      lastName: schoolSchema.students.lastName,
      gender: schoolSchema.students.gender,
      classId: schoolSchema.students.classId,
      isActive: schoolSchema.students.isActive,
      pinUsed: schoolSchema.students.pinUsed,
      lastLoginAt: schoolSchema.students.lastLoginAt,
    })
    .from(schoolSchema.students)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(schoolSchema.students.lastName), asc(schoolSchema.students.firstName))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return NextResponse.json({ students: rows, page, pageSize });
}

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = createStudentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid student data" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const phone = normalizeGhanaPhone(d.guardianPhone);
  if (!phone) {
    return NextResponse.json(
      { error: "Enter a valid Ghana phone number (e.g. 0241234567)" },
      { status: 400 }
    );
  }

  const db = createSchoolDb();
  const pin = generateRandomPin();
  const pinHash = await bcrypt.hash(pin, 10);

  const [student] = await db
    .insert(schoolSchema.students)
    .values({
      studentNumber: d.studentNumber.trim(),
      firstName: d.firstName.trim(),
      lastName: d.lastName.trim(),
      gender: d.gender,
      classId: d.classId,
      pinHash,
      pinUsed: false,
      mustChangePin: true,
      isActive: true,
    })
    .returning();

  const [existingParent] = await db
    .select()
    .from(schoolSchema.users)
    .where(eq(schoolSchema.users.phone, phone))
    .limit(1);

  let parentId = existingParent?.id;
  let parentTempPassword: string | null = null;
  if (!parentId) {
    parentTempPassword = generateRandomPin();
    const tempPassHash = await bcrypt.hash(parentTempPassword, 10);
    const [createdParent] = await db
      .insert(schoolSchema.users)
      .values({
        name: d.guardianName.trim(),
        phone,
        passwordHash: tempPassHash,
        role: "parent",
        mustChangePassword: true,
      })
      .returning({ id: schoolSchema.users.id });
    parentId = createdParent.id;
  }

  await db
    .insert(schoolSchema.parentStudents)
    .values({ parentUserId: parentId, studentId: student.id })
    .onConflictDoNothing();

  return NextResponse.json(
    {
      student,
      generatedPin: pin,
      parentTempPassword,
      parentPhone: existingParent?.phone || phone,
    },
    { status: 201 }
  );
}

export async function PUT(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = updateStudentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid student update" }, { status: 400 });
  }

  const db = createSchoolDb();
  const [existing] = await db
    .select()
    .from(schoolSchema.students)
    .where(eq(schoolSchema.students.id, parsed.data.studentId))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  await db
    .update(schoolSchema.students)
    .set({
      firstName: parsed.data.firstName.trim(),
      lastName: parsed.data.lastName.trim(),
      classId: parsed.data.classId,
      isActive: parsed.data.isActive,
      sessionVersion: parsed.data.isActive
        ? existing.sessionVersion
        : existing.sessionVersion + 1,
      updatedAt: new Date(),
    })
    .where(eq(schoolSchema.students.id, existing.id));

  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = resetPinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid student ID" }, { status: 400 });
  }

  const db = createSchoolDb();
  const [student] = await db
    .select()
    .from(schoolSchema.students)
    .where(eq(schoolSchema.students.id, parsed.data.studentId))
    .limit(1);

  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  if (parsed.data.action === "reset_parent_password") {
    const [link] = await db
      .select({
        parentId: schoolSchema.users.id,
        parentName: schoolSchema.users.name,
        parentPhone: schoolSchema.users.phone,
        sessionVersion: schoolSchema.users.sessionVersion,
      })
      .from(schoolSchema.parentStudents)
      .innerJoin(
        schoolSchema.users,
        eq(schoolSchema.parentStudents.parentUserId, schoolSchema.users.id)
      )
      .where(eq(schoolSchema.parentStudents.studentId, student.id))
      .limit(1);

    if (!link) {
      return NextResponse.json(
        { error: "No guardian linked to this student" },
        { status: 404 }
      );
    }

    const newPassword = generateRandomPin();
    const passwordHash = await bcrypt.hash(newPassword, 10);

    await db
      .update(schoolSchema.users)
      .set({
        passwordHash,
        mustChangePassword: true,
        sessionVersion: link.sessionVersion + 1,
        updatedAt: new Date(),
      })
      .where(eq(schoolSchema.users.id, link.parentId));

    await db.insert(schoolSchema.auditLogs).values({
      actorId: guard.session.user.id,
      actorRole: guard.session.user.role,
      action: "parent.password.reset",
      targetType: "user",
      targetId: link.parentId,
    });

    return NextResponse.json({
      newPassword,
      parentName: link.parentName,
      parentPhone: link.parentPhone || "",
      studentName: `${student.firstName} ${student.lastName}`,
    });
  }

  const newPin = generateRandomPin();
  const pinHash = await bcrypt.hash(newPin, 10);

  await db
    .update(schoolSchema.students)
    .set({
      pinHash,
      pinUsed: false,
      mustChangePin: true,
      sessionVersion: student.sessionVersion + 1,
      updatedAt: new Date(),
    })
    .where(eq(schoolSchema.students.id, student.id));

  await db.insert(schoolSchema.auditLogs).values({
    actorId: guard.session.user.id,
    actorRole: guard.session.user.role,
    action: "student.pin.reset",
    targetType: "student",
    targetId: student.id,
  });

  return NextResponse.json({
    newPin,
    studentNumber: student.studentNumber,
    studentName: `${student.firstName} ${student.lastName}`,
  });
}

export async function DELETE(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "Missing student ID" }, { status: 400 });
  }

  const db = createSchoolDb();
  await db.delete(schoolSchema.students).where(eq(schoolSchema.students.id, id));
  return NextResponse.json({ ok: true });
}
