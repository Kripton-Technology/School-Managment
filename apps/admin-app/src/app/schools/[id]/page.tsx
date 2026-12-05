import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import {
  createAdminDb,
  createSchoolDb,
  adminSchema,
  schoolSchema,
  decryptSecret,
} from "@sms/shared";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
} from "@sms/ui";
import { requireAdminRole } from "@/lib/auth-guards";
import { AdminShell } from "@/components/admin-shell";
import { RestoreVersionButton } from "@/components/restore-version-button";

export default async function SchoolProfileDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAdminRole(["owner", "finance", "support"]);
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
  let versions: (typeof schoolSchema.schoolProfileVersions.$inferSelect)[] = [];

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

    if (profile) {
      versions = await schoolDb
        .select()
        .from(schoolSchema.schoolProfileVersions)
        .where(eq(schoolSchema.schoolProfileVersions.profileId, profile.id))
        .orderBy(desc(schoolSchema.schoolProfileVersions.version))
        .limit(10);
    }
  }

  return (
    <AdminShell userName={`${session.user.name || "Admin"} (${session.user.role})`}>
      <PageHeader
        title={school.name}
        description={`${school.shortName} · ${school.domain || "No custom domain yet"} · School ID: ${school.id}`}
        action={
          <Link href={`/schools/${school.id}/onboarding`}>
            <Button>Edit in wizard</Button>
          </Link>
        }
      />

      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader>
              <CardDescription>Status</CardDescription>
              <CardTitle className="pt-1">
                <Badge variant={school.status === "live" ? "success" : "neutral"}>
                  {school.status}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent />
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Collection mode</CardDescription>
              <CardTitle>
                {school.collectionMode === "platform"
                  ? "Platform collected"
                  : "School collected"}
              </CardTitle>
            </CardHeader>
            <CardContent />
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Result fee and split</CardDescription>
              <CardTitle className="tabular-nums">
                {school.currency} {(school.resultFeePesewas / 100).toFixed(2)} (
                {school.platformSharePct}/{school.schoolSharePct})
              </CardTitle>
            </CardHeader>
            <CardContent />
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Branding summary</CardTitle>
            <CardDescription>
              Version {profile?.version ?? 1}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-2 text-sm">
            <div className="flex items-center gap-3">
              <span className="text-[var(--foreground-muted)]">Primary color:</span>
              <span
                className="inline-block h-5 w-5 rounded border border-[var(--border)]"
                style={{ backgroundColor: profile?.primaryColor || "#1d4ed8" }}
              />
              <span>{profile?.primaryColor || "#1d4ed8"}</span>
            </div>
            <div>
              <span className="text-[var(--foreground-muted)]">Slogan: </span>
              <span>{profile?.slogan || "Not set"}</span>
            </div>
            <div>
              <span className="text-[var(--foreground-muted)]">Gallery photos: </span>
              <span>{profile?.galleryImages?.length ?? 0} of 12</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Profile version history</CardTitle>
            <CardDescription>
              Restore a previous branding or content version if needed.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {versions.length === 0 ? (
              <p className="text-sm text-[var(--foreground-muted)]">
                No previous profile versions recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {versions.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <div>
                      <span className="font-semibold">Version {v.version}</span>
                      <span className="ml-2 text-[var(--foreground-muted)]">
                        by {v.changedBy || "Admin"} on{" "}
                        {new Date(v.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <RestoreVersionButton
                      schoolId={school.id}
                      versionId={v.id}
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
