import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import {
  createAdminDb,
  createSchoolDb,
  adminSchema,
  schoolSchema,
  decryptSecret,
  evaluateLaunchChecklist,
} from "@sms/shared";
import { requireAdminRole } from "@/lib/auth-guards";
import { AdminShell } from "@/components/admin-shell";
import { OnboardingWizard } from "@/components/onboarding-wizard";

export default async function SchoolOnboardingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAdminRole(["owner"]);
  const { id } = await params;

  const adminDb = createAdminDb();
  const [school] = await adminDb
    .select()
    .from(adminSchema.schools)
    .where(eq(adminSchema.schools.id, id))
    .limit(1);

  if (!school) {
    notFound();
  }

  let profile: typeof schoolSchema.schoolProfile.$inferSelect | null = null;
  let adminCount = 0;

  if (school.encryptedConnectionString && process.env.ENCRYPTION_KEY) {
    const conn = decryptSecret(
      school.encryptedConnectionString,
      process.env.ENCRYPTION_KEY
    );
    const schoolDb = createSchoolDb(conn);
    const profiles = await schoolDb
      .select()
      .from(schoolSchema.schoolProfile)
      .limit(1);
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

  return (
    <AdminShell userName={`${session.user.name || "Owner"} (${session.user.role})`}>
      <OnboardingWizard
        initial={{
          school: {
            id: school.id,
            name: school.name,
            shortName: school.shortName,
            domain: school.domain,
            deploymentUrl: school.deploymentUrl,
            status: school.status,
            collectionMode: school.collectionMode,
            resultFeePesewas: school.resultFeePesewas,
            platformSharePct: school.platformSharePct,
            schoolSharePct: school.schoolSharePct,
            settlementBank: school.settlementBank,
            settlementAccount: school.settlementAccount,
            contactPhone: school.contactPhone,
            contactEmail: school.contactEmail,
            onboardingStep: school.onboardingStep,
            hasConnectionString: Boolean(school.encryptedConnectionString),
          },
          profile: profile
            ? {
                slogan: profile.slogan,
                schoolType: profile.schoolType,
                address: profile.address,
                town: profile.town,
                region: profile.region,
                website: profile.website,
                primaryColor: profile.primaryColor,
                logoUrl: profile.logoUrl,
                bannerUrl: profile.bannerUrl,
                welcomeMessage: profile.welcomeMessage,
                aboutText: profile.aboutText,
                visionText: profile.visionText,
                showAdmissions: profile.showAdmissions,
                showGallery: profile.showGallery,
                galleryImages: profile.galleryImages ?? [],
              }
            : null,
          checklist,
        }}
      />
    </AdminShell>
  );
}
