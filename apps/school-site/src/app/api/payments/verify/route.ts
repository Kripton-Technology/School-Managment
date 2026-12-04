import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createSchoolDb, schoolSchema, signInternalPayload } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";
import { verifyParentOwnsStudent } from "@/lib/portal-data";

const verifySchema = z.object({
  reference: z.string().min(3),
  studentId: z.string().uuid(),
});

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole(["student", "parent"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const db = createSchoolDb();
  if (
    guard.session.user.role === "student" &&
    guard.session.user.id !== parsed.data.studentId
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (guard.session.user.role === "parent") {
    const owns = await verifyParentOwnsStudent(
      db,
      guard.session.user.id,
      parsed.data.studentId
    );
    if (!owns) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const [term] = await db
    .select()
    .from(schoolSchema.terms)
    .where(eq(schoolSchema.terms.isCurrent, true))
    .limit(1);

  const adminUrl = process.env.ADMIN_APP_URL;
  const internalSecret = process.env.INTERNAL_API_SECRET;
  const schoolId = process.env.SCHOOL_ID;

  if (!term || !adminUrl || !internalSecret || !schoolId) {
    return NextResponse.json(
      { error: "Verification service not configured" },
      { status: 500 }
    );
  }

  const payload = JSON.stringify({
    reference: parsed.data.reference,
    schoolId,
    studentId: parsed.data.studentId,
    termId: term.id,
  });

  const res = await fetch(
    `${adminUrl.replace(/\/$/, "")}/api/internal/payments/verify`,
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
      { error: data.error || "Verification failed" },
      { status: res.status }
    );
  }

  return NextResponse.json(data);
}
