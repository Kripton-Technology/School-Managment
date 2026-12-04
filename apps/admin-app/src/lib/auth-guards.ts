import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { hasAdminRole, type AdminRole } from "@sms/shared";
import { auth } from "@/auth";

export async function requireAdminSession() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  return session;
}

export async function requireAdminRole(allowed: readonly AdminRole[]) {
  const session = await requireAdminSession();
  if (!hasAdminRole(session.user.role, allowed)) {
    redirect("/unauthorized");
  }
  return session;
}

export async function requireAdminApiRole(allowed: readonly AdminRole[]) {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (!hasAdminRole(session.user.role, allowed)) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { ok: true as const, session };
}
