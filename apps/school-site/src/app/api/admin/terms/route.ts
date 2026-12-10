import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const createYearSchema = z.object({
  action: z.literal("create_year"),
  name: z.string().min(4).max(40),
  startDate: z.string().optional().default(""),
  endDate: z.string().optional().default(""),
  isCurrent: z.boolean().optional().default(true),
});

const createTermSchema = z.object({
  action: z.literal("create_term"),
  academicYearId: z.string().uuid(),
  name: z.string().min(2).max(60),
  termNumber: z.number().int().min(1).max(4),
  startDate: z.string().optional().default(""),
  endDate: z.string().optional().default(""),
  reopeningDate: z.string().optional().default(""),
  isCurrent: z.boolean().optional().default(true),
});

const setCurrentTermSchema = z.object({
  action: z.literal("set_current_term"),
  termId: z.string().uuid(),
});

const toggleTermAccessSchema = z.object({
  action: z.literal("toggle_term_access"),
  termId: z.string().uuid(),
  accessOpen: z.boolean(),
});

export async function GET() {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const db = createSchoolDb();
  const [academicYears, terms] = await Promise.all([
    db
      .select()
      .from(schoolSchema.academicYears)
      .orderBy(desc(schoolSchema.academicYears.createdAt)),
    db
      .select()
      .from(schoolSchema.terms)
      .orderBy(asc(schoolSchema.terms.termNumber), desc(schoolSchema.terms.createdAt)),
  ]);

  return NextResponse.json({ academicYears, terms });
}

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const db = createSchoolDb();

  if (body?.action === "create_year") {
    const parsed = createYearSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid academic year" },
        { status: 400 }
      );
    }

    if (parsed.data.isCurrent) {
      await db.update(schoolSchema.academicYears).set({ isCurrent: false });
    }

    const [created] = await db
      .insert(schoolSchema.academicYears)
      .values({
        name: parsed.data.name.trim(),
        startDate: parsed.data.startDate || null,
        endDate: parsed.data.endDate || null,
        isCurrent: parsed.data.isCurrent,
      })
      .returning();

    return NextResponse.json({ year: created }, { status: 201 });
  }

  if (body?.action === "create_term") {
    const parsed = createTermSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid term" },
        { status: 400 }
      );
    }

    if (parsed.data.isCurrent) {
      await db.update(schoolSchema.terms).set({ isCurrent: false });
    }

    const [created] = await db
      .insert(schoolSchema.terms)
      .values({
        academicYearId: parsed.data.academicYearId,
        name: parsed.data.name.trim(),
        termNumber: parsed.data.termNumber,
        startDate: parsed.data.startDate || null,
        endDate: parsed.data.endDate || null,
        reopeningDate: parsed.data.reopeningDate || null,
        isCurrent: parsed.data.isCurrent,
      })
      .returning();

    return NextResponse.json({ term: created }, { status: 201 });
  }

  if (body?.action === "set_current_term") {
    const parsed = setCurrentTermSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid term ID" }, { status: 400 });
    }

    const [target] = await db
      .select()
      .from(schoolSchema.terms)
      .where(eq(schoolSchema.terms.id, parsed.data.termId))
      .limit(1);

    if (!target) {
      return NextResponse.json({ error: "Term not found" }, { status: 404 });
    }

    await db.update(schoolSchema.terms).set({ isCurrent: false });
    await db
      .update(schoolSchema.terms)
      .set({ isCurrent: true })
      .where(eq(schoolSchema.terms.id, target.id));

    await db.update(schoolSchema.academicYears).set({ isCurrent: false });
    await db
      .update(schoolSchema.academicYears)
      .set({ isCurrent: true })
      .where(eq(schoolSchema.academicYears.id, target.academicYearId));

    return NextResponse.json({ ok: true });
  }

  if (body?.action === "toggle_term_access") {
    const parsed = toggleTermAccessSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    await db
      .update(schoolSchema.terms)
      .set({ accessOpen: parsed.data.accessOpen })
      .where(eq(schoolSchema.terms.id, parsed.data.termId));
    return NextResponse.json({ ok: true, accessOpen: parsed.data.accessOpen });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function DELETE(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "Missing term ID" }, { status: 400 });
  }

  const db = createSchoolDb();
  const [term] = await db
    .select()
    .from(schoolSchema.terms)
    .where(eq(schoolSchema.terms.id, id))
    .limit(1);

  if (!term) {
    return NextResponse.json({ error: "Term not found" }, { status: 404 });
  }
  if (term.isCurrent) {
    return NextResponse.json(
      { error: "Activate another term before deleting the current active term." },
      { status: 400 }
    );
  }

  await db.delete(schoolSchema.terms).where(eq(schoolSchema.terms.id, id));
  return NextResponse.json({ ok: true });
}
