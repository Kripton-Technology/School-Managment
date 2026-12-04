export type AdminRole = "owner" | "finance" | "support";

export type SchoolRole =
  | "school_admin"
  | "head_teacher"
  | "teacher"
  | "class_teacher"
  | "accountant"
  | "parent"
  | "student";

export function hasAdminRole(
  role: string | undefined | null,
  allowed: readonly AdminRole[]
): boolean {
  if (!role) return false;
  return allowed.includes(role as AdminRole);
}

export function hasSchoolRole(
  role: string | undefined | null,
  allowed: readonly SchoolRole[]
): boolean {
  if (!role) return false;
  return allowed.includes(role as SchoolRole);
}

export function getSchoolPortalHome(role: SchoolRole): string {
  switch (role) {
    case "school_admin":
    case "head_teacher":
    case "accountant":
      return "/admin";
    case "teacher":
    case "class_teacher":
      return "/teacher";
    case "parent":
      return "/parent";
    case "student":
      return "/student";
  }
}

export function isIpAllowed(
  clientIp: string | null | undefined,
  allowlist: string[] | null | undefined
): boolean {
  if (!allowlist || allowlist.length === 0) {
    return true;
  }
  if (!clientIp) {
    return false;
  }
  return allowlist.includes(clientIp.trim());
}
