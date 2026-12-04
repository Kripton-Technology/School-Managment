import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import {
  createSchoolDb,
  schoolSchema,
  MAX_IMPORT_BYTES,
  parseAndValidateStudentFile,
  processStudentImportChunk,
  PostgresRateLimiter,
  type ValidatedStudentRow,
} from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

export async function GET() {
  const guard = await requireSchoolApiRole(["school_admin"]);
  if (!guard.ok) return guard.response;

  const db = createSchoolDb();
  const jobs = await db
    .select({
      id: schoolSchema.importJobs.id,
      fileName: schoolSchema.importJobs.fileName,
      uploadedByName: schoolSchema.importJobs.uploadedByName,
      totalRows: schoolSchema.importJobs.totalRows,
      processedRows: schoolSchema.importJobs.processedRows,
      createdCount: schoolSchema.importJobs.createdCount,
      updatedCount: schoolSchema.importJobs.updatedCount,
      errorCount: schoolSchema.importJobs.errorCount,
      status: schoolSchema.importJobs.status,
      hasPinSheet: schoolSchema.importJobs.pinSheetData,
      rollbackExpiresAt: schoolSchema.importJobs.rollbackExpiresAt,
      rolledBackAt: schoolSchema.importJobs.rolledBackAt,
      createdAt: schoolSchema.importJobs.createdAt,
    })
    .from(schoolSchema.importJobs)
    .orderBy(desc(schoolSchema.importJobs.createdAt))
    .limit(20);

  return NextResponse.json({
    jobs: jobs.map((j) => ({
      ...j,
      hasPinSheet: Array.isArray(j.hasPinSheet) && j.hasPinSheet.length > 0,
    })),
  });
}

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin"]);
  if (!guard.ok) return guard.response;

  const db = createSchoolDb();
  const contentType = request.headers.get("content-type") || "";

  // Step 1: Preview uploaded CSV/Excel file
  if (contentType.includes("multipart/form-data")) {
    const limiter = new PostgresRateLimiter(db, schoolSchema.schoolRateLimits);
    const rate = await limiter.check({
      key: `student_import:${guard.session.user.id}`,
      limit: 10,
      windowSeconds: 3600,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many import attempts. Try again later." },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const duplicateMode =
      formData.get("duplicateMode") === "update" ? "update" : "skip";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Select a CSV or Excel file" }, { status: 400 });
    }
    if (file.size > MAX_IMPORT_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 5 MB limit." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const classes = await db
      .select({ id: schoolSchema.classes.id, name: schoolSchema.classes.name })
      .from(schoolSchema.classes);
    const existingStudents = await db
      .select({ studentNumber: schoolSchema.students.studentNumber })
      .from(schoolSchema.students);

    const existingSet = new Set(
      existingStudents.map((s) => s.studentNumber.trim().toUpperCase())
    );

    try {
      const preview = parseAndValidateStudentFile({
        buffer,
        classes,
        existingStudentNumbers: existingSet,
        duplicateMode,
      });
      return NextResponse.json({ preview, fileName: file.name, duplicateMode });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Could not parse file" },
        { status: 400 }
      );
    }
  }

  // Step 2: Start job or process 200-row chunk
  const body = await request.json();

  if (body.action === "start") {
    const [job] = await db
      .insert(schoolSchema.importJobs)
      .values({
        uploadedByUserId: guard.session.user.id,
        uploadedByName: guard.session.user.name || "School Admin",
        fileName: String(body.fileName || "students.xlsx"),
        duplicateMode: body.duplicateMode === "update" ? "update" : "skip",
        totalRows: Number(body.totalRows || 0),
        errorCount: Array.isArray(body.problemRows) ? body.problemRows.length : 0,
        status: "processing",
      })
      .returning({ id: schoolSchema.importJobs.id });

    if (Array.isArray(body.problemRows) && body.problemRows.length > 0) {
      const errorBatch = body.problemRows.slice(0, 500).map(
        (p: {
          rowNumber: number;
          studentNumber?: string;
          message: string;
          rawRow?: Record<string, unknown>;
        }) => ({
          jobId: job.id,
          rowNumber: p.rowNumber,
          studentNumber: p.studentNumber || null,
          message: p.message,
          rawRow: p.rawRow ?? null,
        })
      );
      await db.insert(schoolSchema.importErrors).values(errorBatch);
    }

    return NextResponse.json({ jobId: job.id }, { status: 201 });
  }

  if (body.action === "chunk") {
    const jobId = String(body.jobId || "");
    const rows = (body.rows || []) as ValidatedStudentRow[];
    const isFinal = Boolean(body.isFinal);

    const [job] = await db
      .select()
      .from(schoolSchema.importJobs)
      .where(eq(schoolSchema.importJobs.id, jobId))
      .limit(1);

    if (!job) {
      return NextResponse.json({ error: "Import job not found" }, { status: 404 });
    }

    const result = await processStudentImportChunk({ db, jobId, rows });
    const nextCreatedIds = [...(job.createdStudentIds || []), ...result.createdIds];
    const nextPinEntries = [...(job.pinSheetData || []), ...result.pinEntries];

    const rollbackExpiresAt = isFinal
      ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      : job.rollbackExpiresAt;

    await db
      .update(schoolSchema.importJobs)
      .set({
        processedRows: job.processedRows + rows.length,
        createdCount: job.createdCount + result.createdIds.length,
        updatedCount: job.updatedCount + result.updatedCount,
        createdStudentIds: nextCreatedIds,
        pinSheetData: nextPinEntries,
        status: isFinal ? "completed" : "processing",
        rollbackExpiresAt,
        completedAt: isFinal ? new Date() : null,
      })
      .where(eq(schoolSchema.importJobs.id, jobId));

    if (isFinal) {
      await db.insert(schoolSchema.auditLogs).values({
        actorId: guard.session.user.id,
        actorRole: guard.session.user.role,
        action: "students.bulk_import.completed",
        targetType: "import_job",
        targetId: jobId,
        details: {
          created: job.createdCount + result.createdIds.length,
          updated: job.updatedCount + result.updatedCount,
          errors: job.errorCount,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      processed: job.processedRows + rows.length,
      created: job.createdCount + result.createdIds.length,
      updated: job.updatedCount + result.updatedCount,
    });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
