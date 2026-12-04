import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { createAdminDb, createSchoolDb } from "./client";
import { adminUsers, schools } from "./schema/admin";
import {
  academicYears,
  gradingScales,
  schoolProfile,
  schoolSettings,
  terms,
  users,
  type GradingRule,
} from "./schema/school";
import { encryptSecret } from "../crypto";

export const DEFAULT_GHANA_BASIC_GRADING: GradingRule[] = [
  { minScore: 80, maxScore: 100, grade: "1", remark: "Highest" },
  { minScore: 70, maxScore: 79, grade: "2", remark: "Higher" },
  { minScore: 60, maxScore: 69, grade: "3", remark: "High" },
  { minScore: 55, maxScore: 59, grade: "4", remark: "High Average" },
  { minScore: 50, maxScore: 54, grade: "5", remark: "Average" },
  { minScore: 45, maxScore: 49, grade: "6", remark: "Low Average" },
  { minScore: 40, maxScore: 44, grade: "7", remark: "Low" },
  { minScore: 35, maxScore: 39, grade: "8", remark: "Lower" },
  { minScore: 0, maxScore: 34, grade: "9", remark: "Lowest" },
];

async function seedAdmin() {
  const adminUrl = process.env.ADMIN_DATABASE_URL;
  if (!adminUrl) {
    console.info("Skipping admin DB seed (ADMIN_DATABASE_URL not set).");
    return;
  }

  const db = createAdminDb(adminUrl);
  const ownerEmail =
    process.env.SEED_OWNER_EMAIL || "owner@platform.local";
  const ownerPassword =
    process.env.SEED_OWNER_PASSWORD || "ChangeMeImmediately123!";

  const existingOwner = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.email, ownerEmail))
    .limit(1);

  if (existingOwner.length === 0) {
    const passwordHash = await bcrypt.hash(ownerPassword, 12);
    await db.insert(adminUsers).values({
      email: ownerEmail,
      name: "Platform Owner",
      passwordHash,
      role: "owner",
      isActive: true,
    });
    console.info(`Seeded Platform Owner: ${ownerEmail}`);
  } else {
    console.info(`Platform Owner already exists: ${ownerEmail}`);
  }

  const schoolDbUrl = process.env.DATABASE_URL;
  const encKey = process.env.ENCRYPTION_KEY;
  if (schoolDbUrl && encKey) {
    const existingSchool = await db
      .select({ id: schools.id })
      .from(schools)
      .where(eq(schools.slug, "demo-school"))
      .limit(1);

    if (existingSchool.length === 0) {
      await db.insert(schools).values({
        slug: "demo-school",
        name: "Demo Basic School",
        shortName: "DBS",
        status: "setting_up",
        collectionMode: "platform",
        encryptedConnectionString: encryptSecret(schoolDbUrl, encKey),
        migrationStatus: "up_to_date",
        lastMigratedAt: new Date(),
      });
      console.info("Registered demo-school in admin registry.");
    }
  }
}

async function seedSchool() {
  const schoolUrl = process.env.DATABASE_URL;
  if (!schoolUrl) {
    console.info("Skipping school DB seed (DATABASE_URL not set).");
    return;
  }

  const db = createSchoolDb(schoolUrl);

  const existingProfile = await db
    .select({ id: schoolProfile.id })
    .from(schoolProfile)
    .limit(1);

  if (existingProfile.length === 0) {
    await db.insert(schoolProfile).values({
      name: "Demo Basic School",
      shortName: "DBS",
      slogan: "Knowledge and Integrity",
      schoolType: "Basic",
      primaryColor: "#1d4ed8",
      status: "setting_up",
    });
    console.info("Seeded school_profile.");
  }

  const existingSettings = await db
    .select({ id: schoolSettings.id })
    .from(schoolSettings)
    .limit(1);

  if (existingSettings.length === 0) {
    await db.insert(schoolSettings).values({
      classScoreWeight: 30,
      examScoreWeight: 70,
      scoreEditWindowHours: 48,
    });
    console.info("Seeded school_settings (30/70 weights).");
  }

  const existingScale = await db
    .select({ id: gradingScales.id })
    .from(gradingScales)
    .limit(1);

  if (existingScale.length === 0) {
    await db.insert(gradingScales).values({
      name: "Ghana Basic School (BECE 1-9)",
      isDefault: true,
      rules: DEFAULT_GHANA_BASIC_GRADING,
    });
    console.info("Seeded default Ghana Basic grading scale.");
  }

  const existingYear = await db
    .select({ id: academicYears.id })
    .from(academicYears)
    .limit(1);

  if (existingYear.length === 0) {
    const [year] = await db
      .insert(academicYears)
      .values({
        name: "2026/2027",
        isCurrent: true,
      })
      .returning();

    await db.insert(terms).values([
      {
        academicYearId: year.id,
        name: "Term 1",
        termNumber: 1,
        isCurrent: true,
      },
      {
        academicYearId: year.id,
        name: "Term 2",
        termNumber: 2,
        isCurrent: false,
      },
      {
        academicYearId: year.id,
        name: "Term 3",
        termNumber: 3,
        isCurrent: false,
      },
    ]);
    console.info("Seeded 2026/2027 academic year and Terms 1-3.");
  }

  const schoolAdminEmail =
    process.env.SEED_SCHOOL_ADMIN_EMAIL || "admin@school.local";
  const schoolAdminPassword =
    process.env.SEED_SCHOOL_ADMIN_PASSWORD || "ChangeMeImmediately123!";

  const existingAdmin = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, schoolAdminEmail))
    .limit(1);

  if (existingAdmin.length === 0) {
    const passwordHash = await bcrypt.hash(schoolAdminPassword, 12);
    await db.insert(users).values({
      email: schoolAdminEmail,
      name: "School Administrator",
      passwordHash,
      role: "school_admin",
      isActive: true,
      mustChangePassword: true,
    });
    console.info(`Seeded School Admin: ${schoolAdminEmail}`);
  }
}

async function main() {
  await seedAdmin();
  await seedSchool();
  console.info("Seed completed.");
}

const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].endsWith("seed.ts");

if (isDirectRun) {
  main().catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
}
