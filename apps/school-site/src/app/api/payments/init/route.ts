import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import {
  createSchoolDb,
  schoolSchema,
  PostgresRateLimiter,
  signInternalPayload,
} from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";
import { verifyParentOwnsStudent } from "@/lib/portal-data";

const initSchema = z.object({
  studentId: z.string().uuid(),
});

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole(["student", "parent"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = initSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid student ID" }, { status: 400 });
  }

  const db = createSchoolDb();
  const { studentId } = parsed.data;

  // Ownership check
  if (
    guard.session.user.role === "student" &&
    guard.session.user.id !== studentId
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (guard.session.user.role === "parent") {
    const owns = await verifyParentOwnsStudent(
      db,
      guard.session.user.id,
      studentId
    );
    if (!owns) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const limiter = new PostgresRateLimiter(db, schoolSchema.schoolRateLimits);
  const rate = await limiter.check({
    key: `pay_init:${guard.session.user.id}`,
    limit: 10,
    windowSeconds: 900,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many payment attempts. Wait a few minutes." },
      { status: 429 }
    );
  }

  const [term] = await db
    .select()
    .from(schoolSchema.terms)
    .where(eq(schoolSchema.terms.isCurrent, true))
    .limit(1);

  if (!term) {
    return NextResponse.json({ error: "No active term" }, { status: 400 });
  }

  const adminUrl = process.env.ADMIN_APP_URL;
  const internalSecret = process.env.INTERNAL_API_SECRET;
  const schoolId = process.env.SCHOOL_ID;

  if (!adminUrl || !internalSecret || !schoolId) {
    return NextResponse.json(
      { error: "Payment service is not configured yet." },
      { status: 500 }
    );
  }

  const callbackBase = process.env.AUTH_URL || "http://localhost:3000";
  const callbackPath =
    guard.session.user.role === "parent"
      ? `/parent/results?child=${studentId}`
      : "/student/results";

  const payload = JSON.stringify({
    schoolId,
    studentId,
    termId: term.id,
    email: guard.session.user.email || `${studentId}@student.local`,
    callbackUrl: `${callbackBase.replace(/\/$/, "")}${callbackPath}`,
  });

  const res = await fetch(
    `${adminUrl.replace(/\/$/, "")}/api/internal/payments/init`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-signature": signInternalPayload(payload, internalSecret),
      },
      body: payload,
    }
  );

  const data = await res.json();
  if (!res.ok) {
    return NextResponse.json(
      { error: data.error || "Could not start payment" },
      { status: res.status }
    );
  }

  return NextResponse.json(data);
}
