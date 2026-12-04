import { asc, inArray } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { StaffManager } from "@/components/staff-manager";

export default async function SchoolAdminStaffPage() {
  const session = await requireSchoolRole(["school_admin", "head_teacher"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const staff = await db
    .select({
      id: schoolSchema.users.id,
      name: schoolSchema.users.name,
      email: schoolSchema.users.email,
      phone: schoolSchema.users.phone,
      role: schoolSchema.users.role,
      isActive: schoolSchema.users.isActive,
    })
    .from(schoolSchema.users)
    .where(
      inArray(schoolSchema.users.role, [
        "school_admin",
        "head_teacher",
        "teacher",
        "class_teacher",
        "accountant",
      ])
    )
    .orderBy(asc(schoolSchema.users.name));

  return (
    <StaffManager
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
      initialStaff={staff}
    />
  );
}
