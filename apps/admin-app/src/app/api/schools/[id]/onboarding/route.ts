import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import {
  createAdminDb,
  createSchoolDb,
  adminSchema,
  schoolSchema,
  decryptSecret,
  encryptSecret,
  schoolDetailsSchema,
  schoolBrandingSchema,
  schoolLandingContentSchema,
  schoolAcademicsSchema,
  schoolMoneySchema,
  schoolAdminPersonSchema,
  schoolDomainSchema,
  evaluateLaunchChecklist,
  GHANA_BASIC_GRADING,
  GHANA_SHS_GRADING,
  getEmailProvider,
  getSmsProvider,
  signInternalPayload,
} from "@sms/shared";
import { requireAdminApiRole } from "@/lib/auth-guards";

async function notifySchoolCacheRefresh(deploymentUrl: string | null) {
  const secret = process.env.INTERNAL_API_SECRET;
  const targetUrl =
    deploymentUrl ||
    (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : null);
  if (!targetUrl || !secret) return;

  try {
    const payload = JSON.stringify({
      tag: "school-profile",
      timestamp: Date.now(),
    });
    const signature = signInternalPayload(payload, secret);
    await fetch(`${targetUrl.replace(/\/$/, "")}/api/revalidate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-signature": signature,
      },
      body: payload,
    });
  } catch {
    // Non-blocking: school site might not be reachable in local dev
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApiRole(["owner", "finance", "support"]);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const adminDb = createAdminDb();
  const [school] = await adminDb
    .select()
    .from(adminSchema.schools)
    .where(eq(adminSchema.schools.id, id))
    .limit(1);

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  let profile: typeof schoolSchema.schoolProfile.$inferSelect | null = null;
  let adminCount = 0;

  if (school.encryptedConnectionString && process.env.ENCRYPTION_KEY) {
    const conn = decryptSecret(
      school.encryptedConnectionString,
      process.env.ENCRYPTION_KEY
    );
    const schoolDb = createSchoolDb(conn);
    const profiles = await schoolDb.select().from(schoolSchema.schoolProfile).limit(1);
    profile = profiles[0] ?? null;

    const admins = await schoolDb
      .select({ id: schoolSchema.users.id })
      .from(schoolSchema.users)
      .where(eq(schoolSchema.users.role, "school_admin"));
    adminCount = admins.length;
  }

  const checklist = evaluateLaunchChecklist({
    hasName: Boolean(school.name && school.shortName),
    hasDatabaseConnection: Boolean(school.encryptedConnectionString),
    hasPrimaryColor: Boolean(profile?.primaryColor),
    hasLogo: Boolean(profile?.logoUrl),
    hasMoneyConfig: school.platformSharePct + school.schoolSharePct === 100,
    hasSchoolAdmin: adminCount > 0,
    hasDeploymentUrl: Boolean(school.deploymentUrl || school.domain),
  });

  return NextResponse.json({
    school: {
      id: school.id,
      slug: school.slug,
      name: school.name,
      shortName: school.shortName,
      domain: school.domain,
      deploymentUrl: school.deploymentUrl,
      status: school.status,
      collectionMode: school.collectionMode,
      resultFeePesewas: school.resultFeePesewas,
      platformSharePct: school.platformSharePct,
      schoolSharePct: school.schoolSharePct,
      currency: school.currency,
      settlementBank: school.settlementBank,
      settlementAccount: school.settlementAccount,
      contactName: school.contactName,
      contactPhone: school.contactPhone,
      contactEmail: school.contactEmail,
      onboardingStep: school.onboardingStep,
      hasConnectionString: Boolean(school.encryptedConnectionString),
    },
    profile,
    checklist,
  });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApiRole(["owner"]);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const body = await request.json();
  const step = Number(body.step);
  const action = body.action === "go_live" ? "go_live" : "save";

  const adminDb = createAdminDb();
  const [school] = await adminDb
    .select()
    .from(adminSchema.schools)
    .where(eq(adminSchema.schools.id, id))
    .limit(1);

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const getSchoolDb = (overrideConn?: string) => {
    const raw = overrideConn?.trim();
    if (raw) return createSchoolDb(raw);
    if (!school.encryptedConnectionString || !process.env.ENCRYPTION_KEY) {
      return null;
    }
    return createSchoolDb(
      decryptSecret(school.encryptedConnectionString, process.env.ENCRYPTION_KEY)
    );
  };

  if (step === 1) {
    const parsed = schoolDetailsSchema.safeParse(body.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid details" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    let encryptedConnectionString = school.encryptedConnectionString;
    if (d.connectionString.trim()) {
      if (!process.env.ENCRYPTION_KEY) {
        return NextResponse.json(
          { error: "ENCRYPTION_KEY is not configured" },
          { status: 500 }
        );
      }
      encryptedConnectionString = encryptSecret(
        d.connectionString.trim(),
        process.env.ENCRYPTION_KEY
      );
    }

    await adminDb
      .update(adminSchema.schools)
      .set({
        name: d.name.trim(),
        shortName: d.shortName.trim(),
        contactPhone: d.contactPhone || null,
        contactEmail: d.contactEmail || null,
        encryptedConnectionString,
        onboardingStep: Math.max(school.onboardingStep, 2),
        updatedAt: new Date(),
      })
      .where(eq(adminSchema.schools.id, id));

    const schoolDb = getSchoolDb(d.connectionString);
    if (schoolDb) {
      const existing = await schoolDb.select().from(schoolSchema.schoolProfile).limit(1);
      if (existing.length === 0) {
        await schoolDb.insert(schoolSchema.schoolProfile).values({
          name: d.name.trim(),
          shortName: d.shortName.trim(),
          slogan: d.slogan || null,
          schoolType: d.schoolType,
          address: d.address || null,
          town: d.town || null,
          region: d.region || null,
          phone: d.contactPhone || null,
          email: d.contactEmail || null,
          website: d.website || null,
        });
      } else {
        await schoolDb
          .update(schoolSchema.schoolProfile)
          .set({
            name: d.name.trim(),
            shortName: d.shortName.trim(),
            slogan: d.slogan || null,
            schoolType: d.schoolType,
            address: d.address || null,
            town: d.town || null,
            region: d.region || null,
            phone: d.contactPhone || null,
            email: d.contactEmail || null,
            website: d.website || null,
            version: existing[0].version + 1,
            updatedAt: new Date(),
          })
          .where(eq(schoolSchema.schoolProfile.id, existing[0].id));
      }
    }
  } else if (step === 2) {
    const parsed = schoolBrandingSchema.safeParse(body.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid branding" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const schoolDb = getSchoolDb();
    if (!schoolDb) {
      return NextResponse.json(
        { error: "Connect the school Neon database in Step 1 first." },
        { status: 400 }
      );
    }
    const [existing] = await schoolDb
      .select()
      .from(schoolSchema.schoolProfile)
      .limit(1);
    if (existing) {
      await schoolDb.insert(schoolSchema.schoolProfileVersions).values({
        profileId: existing.id,
        version: existing.version,
        snapshot: existing as unknown as Record<string, unknown>,
        changedBy: guard.session.user.email || guard.session.user.id,
      });
      await schoolDb
        .update(schoolSchema.schoolProfile)
        .set({
          primaryColor: d.primaryColor,
          logoUrl: d.logoUrl ?? existing.logoUrl,
          bannerUrl: d.bannerUrl ?? existing.bannerUrl,
          galleryImages: d.galleryImages,
          version: existing.version + 1,
          updatedAt: new Date(),
        })
        .where(eq(schoolSchema.schoolProfile.id, existing.id));
    }

    await adminDb
      .update(adminSchema.schools)
      .set({
        onboardingStep: Math.max(school.onboardingStep, 3),
        updatedAt: new Date(),
      })
      .where(eq(adminSchema.schools.id, id));
  } else if (step === 3) {
    const parsed = schoolLandingContentSchema.safeParse(body.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid content" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const schoolDb = getSchoolDb();
    if (!schoolDb) {
      return NextResponse.json(
        { error: "Connect the school Neon database in Step 1 first." },
        { status: 400 }
      );
    }
    const [existing] = await schoolDb
      .select()
      .from(schoolSchema.schoolProfile)
      .limit(1);
    if (existing) {
      await schoolDb.insert(schoolSchema.schoolProfileVersions).values({
        profileId: existing.id,
        version: existing.version,
        snapshot: existing as unknown as Record<string, unknown>,
        changedBy: guard.session.user.email || guard.session.user.id,
      });
      await schoolDb
        .update(schoolSchema.schoolProfile)
        .set({
          welcomeMessage: d.welcomeMessage || null,
          aboutText: d.aboutText || null,
          visionText: d.visionText || null,
          showAdmissions: d.showAdmissions,
          showGallery: d.showGallery,
          version: existing.version + 1,
          updatedAt: new Date(),
        })
        .where(eq(schoolSchema.schoolProfile.id, existing.id));
    }

    await adminDb
      .update(adminSchema.schools)
      .set({
        onboardingStep: Math.max(school.onboardingStep, 4),
        updatedAt: new Date(),
      })
      .where(eq(adminSchema.schools.id, id));
  } else if (step === 4) {
    const parsed = schoolAcademicsSchema.safeParse(body.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid academic setup" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const schoolDb = getSchoolDb();
    if (!schoolDb) {
      return NextResponse.json(
        { error: "Connect the school Neon database in Step 1 first." },
        { status: 400 }
      );
    }

    const existingYears = await schoolDb
      .select({ id: schoolSchema.academicYears.id })
      .from(schoolSchema.academicYears)
      .limit(1);
    if (existingYears.length === 0) {
      const [year] = await schoolDb
        .insert(schoolSchema.academicYears)
        .values({ name: d.academicYearName.trim(), isCurrent: true })
        .returning();
      await schoolDb.insert(schoolSchema.terms).values([
        { academicYearId: year.id, name: "Term 1", termNumber: 1, isCurrent: true },
        { academicYearId: year.id, name: "Term 2", termNumber: 2, isCurrent: false },
        { academicYearId: year.id, name: "Term 3", termNumber: 3, isCurrent: false },
      ]);
    }

    const existingScales = await schoolDb
      .select({ id: schoolSchema.gradingScales.id })
      .from(schoolSchema.gradingScales)
      .limit(1);
    if (existingScales.length === 0) {
      await schoolDb.insert(schoolSchema.gradingScales).values({
        name:
          d.gradingTemplate === "ghana_shs"
            ? "Ghana SHS (WASSCE A1-F9)"
            : "Ghana Basic School (BECE 1-9)",
        isDefault: true,
        rules:
          d.gradingTemplate === "ghana_shs"
            ? GHANA_SHS_GRADING
            : GHANA_BASIC_GRADING,
      });
    }

    const classNames = d.classesList
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const name of classNames) {
      await schoolDb
        .insert(schoolSchema.classes)
        .values({ name })
        .onConflictDoNothing();
    }

    const subjectNames = d.subjectsList
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const name of subjectNames) {
      await schoolDb
        .insert(schoolSchema.subjects)
        .values({ name })
        .onConflictDoNothing();
    }

    await adminDb
      .update(adminSchema.schools)
      .set({
        onboardingStep: Math.max(school.onboardingStep, 5),
        updatedAt: new Date(),
      })
      .where(eq(adminSchema.schools.id, id));
  } else if (step === 5) {
    const parsed = schoolMoneySchema.safeParse(body.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payment setup" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const feePesewas = Math.round(d.resultFeeGhs * 100);

    await adminDb
      .update(adminSchema.schools)
      .set({
        collectionMode: d.collectionMode,
        resultFeePesewas: feePesewas,
        platformSharePct: d.platformSharePct,
        schoolSharePct: d.schoolSharePct,
        settlementBank: d.settlementBank || null,
        settlementAccount: d.settlementAccount || null,
        onboardingStep: Math.max(school.onboardingStep, 6),
        updatedAt: new Date(),
      })
      .where(eq(adminSchema.schools.id, id));

    await adminDb.insert(adminSchema.feeConfigVersions).values({
      schoolId: school.id,
      resultFeePesewas: feePesewas,
      platformSharePct: d.platformSharePct,
      schoolSharePct: d.schoolSharePct,
      currency: school.currency,
      changedByAdminId: guard.session.user.id,
    });

    const schoolDb = getSchoolDb();
    if (schoolDb) {
      const [existing] = await schoolDb
        .select()
        .from(schoolSchema.schoolProfile)
        .limit(1);
      if (existing) {
        await schoolDb
          .update(schoolSchema.schoolProfile)
          .set({
            collectionMode: d.collectionMode,
            resultFeePesewas: feePesewas,
            platformSharePct: d.platformSharePct,
            schoolSharePct: d.schoolSharePct,
            updatedAt: new Date(),
          })
          .where(eq(schoolSchema.schoolProfile.id, existing.id));
      }
    }
  } else if (step === 6) {
    const parsed = schoolAdminPersonSchema.safeParse(body.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid admin details" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const schoolDb = getSchoolDb();
    if (!schoolDb) {
      return NextResponse.json(
        { error: "Connect the school Neon database in Step 1 first." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(d.temporaryPassword, 12);
    await schoolDb
      .insert(schoolSchema.users)
      .values({
        email: d.email.trim().toLowerCase(),
        phone: d.phone.trim(),
        name: d.name.trim(),
        passwordHash,
        role: "school_admin",
        isActive: true,
        mustChangePassword: true,
      })
      .onConflictDoNothing();

    const emailProvider = getEmailProvider();
    await emailProvider.send({
      to: d.email,
      subject: `Your ${school.name} Admin Account`,
      text: `Hello ${d.name}, your temporary password is ${d.temporaryPassword}. You will be asked to change it on first login.`,
    });

    const smsProvider = getSmsProvider();
    await smsProvider.send({
      to: d.phone,
      message: `${school.shortName}: Your admin account is ready. Temporary password: ${d.temporaryPassword}`,
    });

    await adminDb
      .update(adminSchema.schools)
      .set({
        onboardingStep: Math.max(school.onboardingStep, 7),
        updatedAt: new Date(),
      })
      .where(eq(adminSchema.schools.id, id));
  } else if (step === 7) {
    const parsed = schoolDomainSchema.safeParse(body.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid domain details" },
        { status: 400 }
      );
    }
    const d = parsed.data;

    await adminDb
      .update(adminSchema.schools)
      .set({
        domain: d.domain.trim() || null,
        deploymentUrl: d.deploymentUrl.trim() || null,
        updatedAt: new Date(),
      })
      .where(eq(adminSchema.schools.id, id));

    if (action === "go_live") {
      const schoolDb = getSchoolDb();
      let hasPrimaryColor = false;
      let hasSchoolAdmin = false;

      if (schoolDb) {
        const [prof] = await schoolDb
          .select()
          .from(schoolSchema.schoolProfile)
          .limit(1);
        hasPrimaryColor = Boolean(prof?.primaryColor);
        const admins = await schoolDb
          .select({ id: schoolSchema.users.id })
          .from(schoolSchema.users)
          .where(eq(schoolSchema.users.role, "school_admin"));
        hasSchoolAdmin = admins.length > 0;
      }

      const checklist = evaluateLaunchChecklist({
        hasName: Boolean(school.name && school.shortName),
        hasDatabaseConnection: Boolean(school.encryptedConnectionString),
        hasPrimaryColor,
        hasLogo: true,
        hasMoneyConfig: school.platformSharePct + school.schoolSharePct === 100,
        hasSchoolAdmin,
        hasDeploymentUrl: Boolean(d.deploymentUrl || d.domain),
      });

      if (!checklist.readyToLaunch) {
        return NextResponse.json(
          { error: "Complete all required checklist items before going live.", checklist },
          { status: 400 }
        );
      }

      await adminDb
        .update(adminSchema.schools)
        .set({ status: "live", updatedAt: new Date() })
        .where(eq(adminSchema.schools.id, id));

      if (schoolDb) {
        const [prof] = await schoolDb
          .select()
          .from(schoolSchema.schoolProfile)
          .limit(1);
        if (prof) {
          await schoolDb
            .update(schoolSchema.schoolProfile)
            .set({ status: "live", updatedAt: new Date() })
            .where(eq(schoolSchema.schoolProfile.id, prof.id));
        }
      }
    }
  } else {
    return NextResponse.json({ error: "Invalid step" }, { status: 400 });
  }

  await adminDb.insert(adminSchema.adminAuditLogs).values({
    actorId: guard.session.user.id,
    action: action === "go_live" ? "school.launched" : `school.onboarding.step_${step}`,
    targetType: "school",
    targetId: id,
  });

  await notifySchoolCacheRefresh(school.deploymentUrl);

  return NextResponse.json({ ok: true });
}
