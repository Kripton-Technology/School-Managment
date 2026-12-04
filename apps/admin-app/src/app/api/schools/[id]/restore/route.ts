import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
  createAdminDb,
  createSchoolDb,
  adminSchema,
  schoolSchema,
  decryptSecret,
} from "@sms/shared";
import { requireAdminApiRole } from "@/lib/auth-guards";

const restoreSchema = z.object({
  versionId: z.string().uuid(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApiRole(["owner"]);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const body = await request.json();
  const parsed = restoreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid version ID" }, { status: 400 });
  }

  const adminDb = createAdminDb();
  const [school] = await adminDb
    .select()
    .from(adminSchema.schools)
    .where(eq(adminSchema.schools.id, id))
    .limit(1);

  if (!school?.encryptedConnectionString || !process.env.ENCRYPTION_KEY) {
    return NextResponse.json(
      { error: "School database is not connected" },
      { status: 400 }
    );
  }

  const conn = decryptSecret(
    school.encryptedConnectionString,
    process.env.ENCRYPTION_KEY
  );
  const schoolDb = createSchoolDb(conn);

  const [targetVersion] = await schoolDb
    .select()
    .from(schoolSchema.schoolProfileVersions)
    .where(eq(schoolSchema.schoolProfileVersions.id, parsed.data.versionId))
    .limit(1);

  if (!targetVersion) {
    return NextResponse.json({ error: "Version not found" }, { status: 404 });
  }

  const [current] = await schoolDb
    .select()
    .from(schoolSchema.schoolProfile)
    .where(eq(schoolSchema.schoolProfile.id, targetVersion.profileId))
    .limit(1);

  if (!current) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  // Save current state to version history before restoring
  await schoolDb.insert(schoolSchema.schoolProfileVersions).values({
    profileId: current.id,
    version: current.version,
    snapshot: current as unknown as Record<string, unknown>,
    changedBy: guard.session.user.email || guard.session.user.id,
  });

  const snap = targetVersion.snapshot;
  await schoolDb
    .update(schoolSchema.schoolProfile)
    .set({
      name: String(snap.name ?? current.name),
      shortName: String(snap.shortName ?? current.shortName),
      slogan: (snap.slogan as string | null) ?? null,
      primaryColor: String(snap.primaryColor ?? current.primaryColor),
      logoUrl: (snap.logoUrl as string | null) ?? null,
      bannerUrl: (snap.bannerUrl as string | null) ?? null,
      welcomeMessage: (snap.welcomeMessage as string | null) ?? null,
      aboutText: (snap.aboutText as string | null) ?? null,
      visionText: (snap.visionText as string | null) ?? null,
      showAdmissions: Boolean(snap.showAdmissions ?? current.showAdmissions),
      showGallery: Boolean(snap.showGallery ?? current.showGallery),
      galleryImages:
        (snap.galleryImages as schoolSchema.GalleryImageItem[]) ??
        current.galleryImages,
      version: current.version + 1,
      updatedAt: new Date(),
    })
    .where(
      and(eq(schoolSchema.schoolProfile.id, current.id))
    );

  await adminDb.insert(adminSchema.adminAuditLogs).values({
    actorId: guard.session.user.id,
    action: "school.profile.restored",
    targetType: "school",
    targetId: id,
    details: { restoredFromVersion: targetVersion.version },
  });

  return NextResponse.json({ ok: true });
}
