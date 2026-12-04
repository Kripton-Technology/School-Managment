import { NextResponse } from "next/server";
import { generateStudentImportTemplateBuffer } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

export async function GET() {
  const guard = await requireSchoolApiRole(["school_admin"]);
  if (!guard.ok) return guard.response;

  const buf = generateStudentImportTemplateBuffer();
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="student-import-template.xlsx"',
    },
  });
}
