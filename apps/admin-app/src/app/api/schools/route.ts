import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import {
  createAdminDb,
  createSchoolDb,
  adminSchema,
  schoolSchema,
  encryptSecret,
  schoolDetailsSchema,
} from "@sms/shared";
import { requireAdminApiRole } from "@/lib/auth-guards";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function GET() {
  const guard = await requireAdminApiRole(["owner", "finance", "support"]);
  if (!guard.ok) return guard.response;

  const db = createAdminDb();
  const rows = await db
    .select({
      id: adminSchema.schools.id,
      slug: adminSchema.schools.slug,
      name: adminSchema.schools.name,
      shortName: adminSchema.schools.shortName,
      domain: adminSchema.schools.domain,
      status: adminSchema.schools.status,
      collectionMode: adminSchema.schools.collectionMode,
      onboardingStep: adminSchema.schools.onboardingStep,
      resultFeePesewas: adminSchema.schools.resultFeePesewas,
      platformSharePct: adminSchema.schools.platformSharePct,
      schoolSharePct: adminSchema.schools.schoolSharePct,
      currency: adminSchema.schools.currency,
      createdAt: adminSchema.schools.createdAt,
    })
    .from(adminSchema.schools)
    .orderBy(desc(adminSchema.schools.createdAt));

  return NextResponse.json({ schools: rows });
}

export async function POST(request: Request) {
  const guard = await requireAdminApiRole(["owner"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = schoolDetailsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid school details" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const db = createAdminDb();
  const slug = `${slugify(data.shortName || data.name)}-${Date.now().toString(36).slice(-4)}`;

  let encryptedConnectionString: string | null = null;
  if (data.connectionString.trim()) {
    const encKey = process.env.ENCRYPTION_KEY;
    if (!encKey) {
      return NextResponse.json(
        { error: "ENCRYPTION_KEY is not configured" },
        { status: 500 }
      );
    }
    encryptedConnectionString = encryptSecret(
      data.connectionString.trim(),
      encKey
    );
  }

  const [created] = await db
    .insert(adminSchema.schools)
    .values({
      slug,
      name: data.name.trim(),
      shortName: data.shortName.trim(),
      contactPhone: data.contactPhone || null,
      contactEmail: data.contactEmail || null,
      encryptedConnectionString,
      onboardingStep: 2,
      status: "setting_up",
    })
    .returning({
      id: adminSchema.schools.id,
      slug: adminSchema.schools.slug,
      name: adminSchema.schools.name,
    });

  // If connection string was provided, initialize school_profile in the school DB
  if (data.connectionString.trim()) {
    const schoolDb = createSchoolDb(data.connectionString.trim());
    const existing = await schoolDb
      .select({ id: schoolSchema.schoolProfile.id })
      .from(schoolSchema.schoolProfile)
      .limit(1);

    if (existing.length === 0) {
      await schoolDb.insert(schoolSchema.schoolProfile).values({
        name: data.name.trim(),
        shortName: data.shortName.trim(),
        slogan: data.slogan || null,
        schoolType: data.schoolType,
        address: data.address || null,
        town: data.town || null,
        region: data.region || null,
        phone: data.contactPhone || null,
        email: data.contactEmail || null,
        website: data.website || null,
        status: "setting_up",
      });
    } else {
      await schoolDb
        .update(schoolSchema.schoolProfile)
        .set({
          name: data.name.trim(),
          shortName: data.shortName.trim(),
          slogan: data.slogan || null,
          schoolType: data.schoolType,
          address: data.address || null,
          town: data.town || null,
          region: data.region || null,
          phone: data.contactPhone || null,
          email: data.contactEmail || null,
          website: data.website || null,
          updatedAt: new Date(),
        })
        .where(eq(schoolSchema.schoolProfile.id, existing[0].id));
    }
  }

  await db.insert(adminSchema.adminAuditLogs).values({
    actorId: guard.session.user.id,
    action: "school.created",
    targetType: "school",
    targetId: created.id,
    details: { name: created.name, slug: created.slug },
  });

  return NextResponse.json({ school: created }, { status: 201 });
}
