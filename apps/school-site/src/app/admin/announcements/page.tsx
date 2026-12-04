import { desc } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { AnnouncementsManager } from "@/components/announcements-manager";

export default async function SchoolAdminAnnouncementsPage() {
  const session = await requireSchoolRole(["school_admin", "head_teacher"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const rows = await db
    .select()
    .from(schoolSchema.announcements)
    .orderBy(desc(schoolSchema.announcements.createdAt))
    .limit(50);

  return (
    <AnnouncementsManager
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
      initialAnnouncements={rows.map((r) => ({
        id: r.id,
        title: r.title,
        body: r.body,
        audience: r.audience,
        createdAt: r.createdAt.toLocaleDateString(),
      }))}
    />
  );
}
