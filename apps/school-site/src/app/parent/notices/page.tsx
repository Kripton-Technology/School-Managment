import { desc } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  PageHeader,
} from "@sms/ui";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { StudentParentShell } from "@/components/student-parent-shell";

export default async function ParentNoticesPage() {
  const session = await requireSchoolRole(["parent"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const notices = await db
    .select()
    .from(schoolSchema.announcements)
    .orderBy(desc(schoolSchema.announcements.createdAt))
    .limit(50);

  const parentNotices = notices.filter(
    (n) => n.audience === "all" || n.audience === "parents"
  );

  return (
    <StudentParentShell
      mode="parent"
      schoolName={profile.name}
      userName={session.user.name || "Parent"}
    >
      <PageHeader
        title="School notices"
        description="Announcements and updates from the school office."
      />

      {parentNotices.length === 0 ? (
        <EmptyState message="No announcements posted yet." />
      ) : (
        <div className="space-y-4">
          {parentNotices.map((n) => (
            <Card key={n.id}>
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">{n.title}</h2>
                  <Badge variant="neutral">
                    {n.createdAt.toLocaleDateString()}
                  </Badge>
                </div>
                <p className="text-base text-[var(--foreground-muted)] whitespace-pre-line">
                  {n.body}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </StudentParentShell>
  );
}
