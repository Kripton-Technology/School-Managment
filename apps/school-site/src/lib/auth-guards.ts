import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { hasSchoolRole, type SchoolRole } from "@sms/shared";
import { auth } from "@/auth";

export async function requireSchoolSession(options?: {
  allowPasswordChange?: boolean;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  if (session.user.mustChangePassword && !options?.allowPasswordChange) {
    redirect("/change-password");
  }
  return session;
}

export async function requireSchoolRole(allowed: readonly SchoolRole[]) {
  const session = await requireSchoolSession();
  if (!hasSchoolRole(session.user.role, allowed)) {
    redirect("/unauthorized");
  }
  return session;
}

export async function requireSchoolApiRole(allowed: readonly SchoolRole[]) {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (!hasSchoolRole(session.user.role, allowed)) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { ok: true as const, session };
}
