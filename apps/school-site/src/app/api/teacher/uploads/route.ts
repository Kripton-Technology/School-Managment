import { NextResponse } from "next/server";
import { getStorageProvider } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  if (!guard.ok) return guard.response;

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file selected" }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, WebP images or PDF files are allowed." },
      { status: 400 }
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "File must be 10 MB or smaller." },
      { status: 400 }
    );
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "pdf";
  const safeExt = ext.replace(/[^a-z0-9]/g, "") || "pdf";
  const key = `homework/${guard.session.user.id}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${safeExt}`;

  const storage = getStorageProvider();
  const buffer = Buffer.from(await file.arrayBuffer());
  const uploaded = await storage.upload({
    key,
    body: buffer,
    contentType: file.type,
  });

  return NextResponse.json(uploaded, { status: 201 });
}
