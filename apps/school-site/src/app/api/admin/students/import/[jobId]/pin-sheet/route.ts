import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

export async function GET(
  _request: Request,
  context: { params: Promise<{ jobId: string }> }
) {
  const guard = await requireSchoolApiRole(["school_admin"]);
  if (!guard.ok) return guard.response;

  const { jobId } = await context.params;
  const db = createSchoolDb();
  const [job] = await db
    .select()
    .from(schoolSchema.importJobs)
    .where(eq(schoolSchema.importJobs.id, jobId))
    .limit(1);

  if (!job) {
    return NextResponse.json({ error: "Import job not found" }, { status: 404 });
  }

  if (!job.pinSheetData || job.pinSheetData.length === 0) {
    return NextResponse.json(
      {
        error:
          "PIN sheet was already downloaded. Reset individual student PINs if needed.",
      },
      { status: 410 }
    );
  }

  const sorted = [...job.pinSheetData].sort((a, b) =>
    a.className.localeCompare(b.className) ||
    a.studentName.localeCompare(b.studentName)
  );

  const lines = [
    "Class,Student Number,Student Name,Login PIN",
    ...sorted.map(
      (r) =>
        `"${r.className}","${r.studentNumber}","${r.studentName}","${r.pin}"`
    ),
  ];

  // Clear plain PINs after one-time download
  await db
    .update(schoolSchema.importJobs)
    .set({ pinSheetData: null })
    .where(eq(schoolSchema.importJobs.id, jobId));

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pin-sheet-${jobId.slice(0, 8)}.csv"`,
    },
  });
}
