import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const schoolAdminProfileUpdateSchema = z.object({
  welcomeMessage: z.string().max(2000).optional().default(""),
  aboutText: z.string().max(4000).optional().default(""),
  visionText: z.string().max(1000).optional().default(""),
  phone: z.string().max(40).optional().default(""),
  email: z.string().email().or(z.literal("")).optional().default(""),
  address: z.string().max(200).optional().default(""),
  showAdmissions: z.boolean().default(false),
  showGallery: z.boolean().default(true),
  primaryColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Choose a valid hex primary color")
    .optional(),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Choose a valid hex accent color")
    .optional(),
});

export async function PUT(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = schoolAdminProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile data" },
      { status: 400 }
    );
  }

  const db = createSchoolDb();
  const [current] = await db
    .select()
    .from(schoolSchema.schoolProfile)
    .limit(1);

  if (!current) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  await db.insert(schoolSchema.schoolProfileVersions).values({
    profileId: current.id,
    version: current.version,
    snapshot: current as unknown as Record<string, unknown>,
    changedBy: guard.session.user.email || guard.session.user.id,
  });

  const d = parsed.data;
  await db
    .update(schoolSchema.schoolProfile)
    .set({
      welcomeMessage: d.welcomeMessage || null,
      aboutText: d.aboutText || null,
      visionText: d.visionText || null,
      phone: d.phone || null,
      email: d.email || null,
      address: d.address || null,
      showAdmissions: d.showAdmissions,
      showGallery: d.showGallery,
      ...(d.primaryColor ? { primaryColor: d.primaryColor } : {}),
      ...(d.accentColor ? { accentColor: d.accentColor } : {}),
      version: current.version + 1,
      updatedAt: new Date(),
    })
    .where(eq(schoolSchema.schoolProfile.id, current.id));

  await db.insert(schoolSchema.auditLogs).values({
    actorId: guard.session.user.id,
    actorRole: guard.session.user.role,
    action: "school_profile.updated",
    targetType: "school_profile",
    targetId: current.id,
  });

  revalidateTag("school-profile");
  revalidatePath("/", "layout");
  revalidatePath("/");

  return NextResponse.json({ ok: true });
}
