import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { SchoolProfileEditor } from "@/components/school-profile-editor";

export default async function SchoolAdminProfilePage() {
  const session = await requireSchoolRole(["school_admin"]);
  const profile = await getCachedSchoolProfile();

  return (
    <SchoolProfileEditor
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
      initial={{
        welcomeMessage: profile.welcomeMessage || "",
        aboutText: profile.aboutText || "",
        visionText: profile.visionText || "",
        phone: profile.phone || "",
        email: profile.email || "",
        address: profile.address || "",
        showAdmissions: profile.showAdmissions,
        showGallery: profile.showGallery,
        primaryColor: profile.primaryColor,
        accentColor: profile.accentColor,
      }}
    />
  );
}
