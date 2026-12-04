import {
  createAdminDb,
  adminSchema,
  decryptSecret,
} from "@sms/shared";

export async function getActivePaystackSecretKey(): Promise<string | null> {
  const encKey = process.env.ENCRYPTION_KEY;
  if (process.env.ADMIN_DATABASE_URL && encKey) {
    try {
      const db = createAdminDb();
      const [settings] = await db
        .select()
        .from(adminSchema.platformPaymentSettings)
        .limit(1);

      if (settings) {
        const encrypted =
          settings.mode === "live"
            ? settings.liveSecretKeyEncrypted
            : settings.testSecretKeyEncrypted;

        if (encrypted) {
          return decryptSecret(encrypted, encKey);
        }
      }
    } catch {
      // Fall back to env var if DB lookup fails
    }
  }

  return process.env.PAYSTACK_SECRET_KEY || null;
}
