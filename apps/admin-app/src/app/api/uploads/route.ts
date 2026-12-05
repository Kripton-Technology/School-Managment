import { NextResponse } from "next/server";
import { getStorageProvider } from "@sms/shared";
import { requireAdminApiRole } from "@/lib/auth-guards";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
]);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  const guard = await requireAdminApiRole(["owner"]);
  if (!guard.ok) return guard.response;

  const formData = await request.formData();
  const file = formData.get("file");
  const schoolId = String(formData.get("schoolId") || "draft").replace(
    /[^a-zA-Z0-9_-]/g,
    ""
  );
  const folder = String(formData.get("folder") || "images").replace(
    /[^a-zA-Z0-9_-]/g,
    ""
  );
  const previousKey = formData.get("previousKey")
    ? String(formData.get("previousKey"))
    : null;

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image file provided" }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, WebP, or SVG images are allowed." },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be 5 MB or smaller." },
      { status: 400 }
    );
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const safeExt = ext.replace(/[^a-z0-9]/g, "") || "png";
  const key = `schools/${schoolId}/${folder}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${safeExt}`;

  const storage = getStorageProvider();
  const buffer = Buffer.from(await file.arrayBuffer());

  if (previousKey) {
    await storage.delete(previousKey);
  }

  const uploaded = await storage.upload({
    key,
    body: buffer,
    contentType: file.type,
  });

  return NextResponse.json(uploaded, { status: 201 });
}
