import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import {
  createSchoolDb,
  normalizeGhanaPhone,
  PostgresRateLimiter,
  schoolSchema,
} from "@sms/shared";

const verifySchema = z.discriminatedUnion("accountType", [
  z.object({
    step: z.literal("verify"),
    accountType: z.literal("student"),
    studentNumber: z.string().min(2),
    fullName: z.string().min(2),
    guardianPhone: z.string().min(9),
  }),
  z.object({
    step: z.literal("verify"),
    accountType: z.literal("parent"),
    phone: z.string().min(9),
    fullName: z.string().min(2),
    studentNumber: z.string().min(2),
  }),
  z.object({
    step: z.literal("verify"),
    accountType: z.literal("staff"),
    email: z.string().email(),
    phone: z.string().min(9),
    fullName: z.string().min(2),
  }),
]);

const completeSchema = z.object({
  step: z.literal("complete"),
  resetToken: z.string().min(10),
  newSecret: z
    .string()
    .min(6, "New password or PIN must be at least 6 characters")
    .max(128),
});

interface ResetTokenPayload {
  id: string;
  userType: "student" | "user";
  sessionVersion: number;
  exp: number;
}

function getResetSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.INTERNAL_API_SECRET ||
    "sms-fallback-reset-secret"
  );
}

function signResetToken(payload: ResetTokenPayload): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getResetSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

function verifyResetToken(token: string): ResetTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getResetSecret())
    .update(data)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as ResetTokenPayload;
    if (!parsed.id || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export async function POST(request: Request) {
  const hdrs = await headers();
  const clientIp =
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    hdrs.get("x-real-ip") ||
    "unknown";

  const db = createSchoolDb();
  const limiter = new PostgresRateLimiter(db, schoolSchema.schoolRateLimits);

  const body = await request.json();

  if (body?.step === "complete") {
    const rateCheck = await limiter.check({
      key: `password_reset_complete:${clientIp}`,
      limit: 5,
      windowSeconds: 900,
    });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please wait 15 minutes." },
        { status: 429 }
      );
    }

    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const tokenData = verifyResetToken(parsed.data.resetToken);
    if (!tokenData) {
      return NextResponse.json(
        { error: "Reset session expired. Please verify your details again." },
        { status: 400 }
      );
    }

    const newHash = await bcrypt.hash(parsed.data.newSecret, 12);

    if (tokenData.userType === "student") {
      const [student] = await db
        .select()
        .from(schoolSchema.students)
        .where(eq(schoolSchema.students.id, tokenData.id))
        .limit(1);

      if (
        !student ||
        !student.isActive ||
        student.sessionVersion !== tokenData.sessionVersion
      ) {
        return NextResponse.json(
          { error: "Reset session is no longer valid." },
          { status: 400 }
        );
      }

      await db
        .update(schoolSchema.students)
        .set({
          pinHash: newHash,
          mustChangePin: false,
          pinUsed: true,
          sessionVersion: student.sessionVersion + 1,
          updatedAt: new Date(),
        })
        .where(eq(schoolSchema.students.id, student.id));

      await db.insert(schoolSchema.auditLogs).values({
        actorId: student.id,
        actorRole: "student",
        action: "auth.student.pin_reset_self",
        targetType: "student",
        targetId: student.id,
      });

      return NextResponse.json({ ok: true });
    }

    const [user] = await db
      .select()
      .from(schoolSchema.users)
      .where(eq(schoolSchema.users.id, tokenData.id))
      .limit(1);

    if (
      !user ||
      !user.isActive ||
      user.sessionVersion !== tokenData.sessionVersion
    ) {
      return NextResponse.json(
        { error: "Reset session is no longer valid." },
        { status: 400 }
      );
    }

    await db
      .update(schoolSchema.users)
      .set({
        passwordHash: newHash,
        mustChangePassword: false,
        sessionVersion: user.sessionVersion + 1,
        updatedAt: new Date(),
      })
      .where(eq(schoolSchema.users.id, user.id));

    await db.insert(schoolSchema.auditLogs).values({
      actorId: user.id,
      actorRole: user.role,
      action: "auth.user.password_reset_self",
      targetType: "user",
      targetId: user.id,
    });

    return NextResponse.json({ ok: true });
  }

  // Step 1: Verify identity
  const rateCheck = await limiter.check({
    key: `password_reset_verify:${clientIp}`,
    limit: 5,
    windowSeconds: 900,
  });
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many reset attempts. Please wait 15 minutes." },
      { status: 429 }
    );
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fill in all required verification fields." },
      { status: 400 }
    );
  }

  const genericFail = NextResponse.json(
    {
      error:
        "We could not verify those details. Check your information or contact the school office.",
    },
    { status: 400 }
  );

  const d = parsed.data;

  if (d.accountType === "student") {
    const phone = normalizeGhanaPhone(d.guardianPhone);
    if (!phone) return genericFail;

    const [student] = await db
      .select()
      .from(schoolSchema.students)
      .where(eq(schoolSchema.students.studentNumber, d.studentNumber.trim()))
      .limit(1);

    if (!student || !student.isActive) return genericFail;
    const expectedName = normalizeName(`${student.firstName} ${student.lastName}`);
    if (normalizeName(d.fullName) !== expectedName) return genericFail;

    const [linkedParent] = await db
      .select({ phone: schoolSchema.users.phone })
      .from(schoolSchema.parentStudents)
      .innerJoin(
        schoolSchema.users,
        eq(schoolSchema.parentStudents.parentUserId, schoolSchema.users.id)
      )
      .where(
        and(
          eq(schoolSchema.parentStudents.studentId, student.id),
          eq(schoolSchema.users.phone, phone)
        )
      )
      .limit(1);

    if (!linkedParent) return genericFail;

    const resetToken = signResetToken({
      id: student.id,
      userType: "student",
      sessionVersion: student.sessionVersion,
      exp: Date.now() + 10 * 60 * 1000,
    });
    return NextResponse.json({ ok: true, resetToken });
  }

  if (d.accountType === "parent") {
    const phone = normalizeGhanaPhone(d.phone);
    if (!phone) return genericFail;

    const [parent] = await db
      .select()
      .from(schoolSchema.users)
      .where(
        and(
          eq(schoolSchema.users.phone, phone),
          eq(schoolSchema.users.role, "parent")
        )
      )
      .limit(1);

    if (!parent || !parent.isActive) return genericFail;
    if (normalizeName(d.fullName) !== normalizeName(parent.name)) {
      return genericFail;
    }

    const [linkedChild] = await db
      .select({ id: schoolSchema.students.id })
      .from(schoolSchema.parentStudents)
      .innerJoin(
        schoolSchema.students,
        eq(schoolSchema.parentStudents.studentId, schoolSchema.students.id)
      )
      .where(
        and(
          eq(schoolSchema.parentStudents.parentUserId, parent.id),
          eq(schoolSchema.students.studentNumber, d.studentNumber.trim())
        )
      )
      .limit(1);

    if (!linkedChild) return genericFail;

    const resetToken = signResetToken({
      id: parent.id,
      userType: "user",
      sessionVersion: parent.sessionVersion,
      exp: Date.now() + 10 * 60 * 1000,
    });
    return NextResponse.json({ ok: true, resetToken });
  }

  // Staff / Teacher
  const phone = normalizeGhanaPhone(d.phone);
  if (!phone) return genericFail;

  const [staff] = await db
    .select()
    .from(schoolSchema.users)
    .where(
      and(
        eq(schoolSchema.users.email, d.email.trim().toLowerCase()),
        ne(schoolSchema.users.role, "parent")
      )
    )
    .limit(1);

  if (!staff || !staff.isActive) return genericFail;
  if (normalizeName(d.fullName) !== normalizeName(staff.name)) return genericFail;
  if (!staff.phone || staff.phone !== phone) return genericFail;

  const resetToken = signResetToken({
    id: staff.id,
    userType: "user",
    sessionVersion: staff.sessionVersion,
    exp: Date.now() + 10 * 60 * 1000,
  });
  return NextResponse.json({ ok: true, resetToken });
}
