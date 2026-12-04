import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminHomeClient } from "@/components/admin-home-client";

export default async function AdminHomePage() {
  const dbConfigured = Boolean(process.env.ADMIN_DATABASE_URL);

  if (dbConfigured) {
    const session = await auth();
    if (!session?.user?.id) {
      redirect("/login");
    }

    return (
      <AdminHomeClient
        userName={session.user.name || "Platform Owner"}
        userRole={session.user.role}
        totpEnabled={session.user.totpEnabled}
        dbConfigured={true}
      />
    );
  }

  return (
    <AdminHomeClient
      userName="Platform Owner"
      userRole="owner"
      totpEnabled={false}
      dbConfigured={false}
    />
  );
}
