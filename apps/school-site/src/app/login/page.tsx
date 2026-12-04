import { getCachedSchoolProfile } from "@/lib/school-profile";
import { LoginForm } from "@/components/login-form";

export default async function SchoolLoginPage() {
  const profile = await getCachedSchoolProfile();

  return (
    <LoginForm
      schoolName={profile.name}
      shortName={profile.shortName}
      slogan={profile.slogan}
      logoUrl={profile.logoUrl}
    />
  );
}
