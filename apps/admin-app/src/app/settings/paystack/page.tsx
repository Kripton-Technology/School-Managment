import { createAdminDb, adminSchema } from "@sms/shared";
import { requireAdminRole } from "@/lib/auth-guards";
import { AdminShell } from "@/components/admin-shell";
import { PaystackSettingsClient } from "@/components/paystack-settings-client";

export default async function AdminPaystackSettingsPage() {
  const session = await requireAdminRole(["owner"]);
  const db = createAdminDb();
  const [settings] = await db
    .select({
      mode: adminSchema.platformPaymentSettings.mode,
      testPublicKey: adminSchema.platformPaymentSettings.testPublicKey,
      testSecretKeyMasked:
        adminSchema.platformPaymentSettings.testSecretKeyMasked,
      livePublicKey: adminSchema.platformPaymentSettings.livePublicKey,
      liveSecretKeyMasked:
        adminSchema.platformPaymentSettings.liveSecretKeyMasked,
    })
    .from(adminSchema.platformPaymentSettings)
    .limit(1);

  return (
    <AdminShell
      userName={`${session.user.name || "Owner"} (${session.user.role})`}
    >
      <PaystackSettingsClient
        initial={{
          mode: settings?.mode === "live" ? "live" : "test",
          testPublicKey: settings?.testPublicKey ?? "",
          testSecretKeyMasked: settings?.testSecretKeyMasked ?? null,
          livePublicKey: settings?.livePublicKey ?? "",
          liveSecretKeyMasked: settings?.liveSecretKeyMasked ?? null,
        }}
      />
    </AdminShell>
  );
}
