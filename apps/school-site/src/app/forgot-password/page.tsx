import { getCachedSchoolProfile } from "@/lib/school-profile";
import { ForgotPasswordForm } from "@/components/forgot-password-form";

export default async function ForgotPasswordPage() {
  const profile = await getCachedSchoolProfile();

  return (
    <ForgotPasswordForm
      schoolName={profile.name}
      shortName={profile.shortName}
      logoUrl={profile.logoUrl}
    />
  );
}
