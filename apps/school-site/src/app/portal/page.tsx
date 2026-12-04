import { redirect } from "next/navigation";
import { getSchoolPortalHome } from "@sms/shared";
import { requireSchoolSession } from "@/lib/auth-guards";

export default async function PortalRedirectPage() {
  const session = await requireSchoolSession();
  redirect(getSchoolPortalHome(session.user.role));
}
