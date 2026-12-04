import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const schoolStatusEnum = pgEnum("school_status", [
  "setting_up",
  "live",
  "suspended",
  "archived",
]);

export const collectionModeEnum = pgEnum("collection_mode", [
  "platform",
  "school",
]);

export const migrationStatusEnum = pgEnum("migration_status", [
  "pending",
  "up_to_date",
  "failed",
]);

export const adminRoleEnum = pgEnum("admin_role", [
  "owner",
  "finance",
  "support",
]);

export const schools = pgTable(
  "schools",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    shortName: text("short_name").notNull(),
    domain: text("domain"),
    deploymentUrl: text("deployment_url"),
    status: schoolStatusEnum("status").notNull().default("setting_up"),
    collectionMode: collectionModeEnum("collection_mode")
      .notNull()
      .default("platform"),
    // AES-256-GCM encrypted Neon pooled connection string; never sent to browser
    encryptedConnectionString: text("encrypted_connection_string"),
    paystackSubaccountCode: text("paystack_subaccount_code"),
    subaccountStatus: text("subaccount_status").default("not_configured"),
    settlementBank: text("settlement_bank"),
    settlementAccount: text("settlement_account"),
    resultFeePesewas: integer("result_fee_pesewas").notNull().default(15000),
    platformSharePct: integer("platform_share_pct").notNull().default(55),
    schoolSharePct: integer("school_share_pct").notNull().default(45),
    currency: text("currency").notNull().default("GHS"),
    contactName: text("contact_name"),
    contactPhone: text("contact_phone"),
    contactEmail: text("contact_email"),
    onboardingStep: integer("onboarding_step").notNull().default(1),
    migrationStatus: migrationStatusEnum("migration_status")
      .notNull()
      .default("pending"),
    lastMigratedAt: timestamp("last_migrated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("schools_slug_idx").on(table.slug),
    index("schools_status_idx").on(table.status),
    index("schools_domain_idx").on(table.domain),
  ]
);

export const adminUsers = pgTable(
  "admin_users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: adminRoleEnum("role").notNull().default("support"),
    totpSecretEncrypted: text("totp_secret_encrypted"),
    totpEnabled: boolean("totp_enabled").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    sessionVersion: integer("session_version").notNull().default(1),
    ipAllowlist: jsonb("ip_allowlist").$type<string[] | null>(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("admin_users_email_idx").on(table.email)]
);

export const feeConfigVersions = pgTable(
  "fee_config_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => schools.id, { onDelete: "cascade" }),
    resultFeePesewas: integer("result_fee_pesewas").notNull(),
    platformSharePct: integer("platform_share_pct").notNull(),
    schoolSharePct: integer("school_share_pct").notNull(),
    currency: text("currency").notNull().default("GHS"),
    effectiveFromTermName: text("effective_from_term_name"),
    changedByAdminId: uuid("changed_by_admin_id").references(
      () => adminUsers.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("fee_config_school_idx").on(table.schoolId)]
);

export const adminAuditLogs = pgTable(
  "admin_audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => adminUsers.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    details: jsonb("details").$type<Record<string, unknown>>(),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("admin_audit_actor_idx").on(table.actorId),
    index("admin_audit_created_idx").on(table.createdAt),
  ]
);

export const adminRateLimits = pgTable("admin_rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

// Stage 10-13: Settlements, Payouts, Webhook Events
export const schoolSettlements = pgTable(
  "school_settlements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => schools.id, { onDelete: "cascade" }),
    termName: text("term_name").notNull(),
    expectedPlatformPesewas: integer("expected_platform_pesewas")
      .notNull()
      .default(0),
    paidPesewas: integer("paid_pesewas").notNull().default(0),
    reference: text("reference"),
    proofUrl: text("proof_url"),
    status: text("status").notNull().default("pending"), // pending | partial | settled
    settledByAdminId: uuid("settled_by_admin_id").references(
      () => adminUsers.id,
      { onDelete: "set null" }
    ),
    settledAt: timestamp("settled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("settlements_school_idx").on(table.schoolId)]
);

export const schoolPayouts = pgTable(
  "school_payouts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => schools.id, { onDelete: "cascade" }),
    termName: text("term_name").notNull(),
    amountPesewas: integer("amount_pesewas").notNull(),
    reference: text("reference").notNull(),
    paidByAdminId: uuid("paid_by_admin_id").references(() => adminUsers.id, {
      onDelete: "set null",
    }),
    paidAt: timestamp("paid_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("payouts_school_idx").on(table.schoolId)]
);

export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    provider: text("provider").notNull().default("paystack"),
    eventType: text("event_type").notNull(),
    reference: text("reference").notNull(),
    schoolId: uuid("school_id"),
    status: text("status").notNull().default("processed"), // processed | failed | ignored
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("webhook_events_ref_idx").on(table.reference),
    index("webhook_events_created_idx").on(table.createdAt),
  ]
);

export const platformPaymentSettings = pgTable("platform_payment_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  mode: text("mode").notNull().default("test"), // "test" | "live"
  testPublicKey: text("test_public_key"),
  testSecretKeyEncrypted: text("test_secret_key_encrypted"),
  testSecretKeyMasked: text("test_secret_key_masked"),
  livePublicKey: text("live_public_key"),
  liveSecretKeyEncrypted: text("live_secret_key_encrypted"),
  liveSecretKeyMasked: text("live_secret_key_masked"),
  updatedByAdminId: uuid("updated_by_admin_id").references(() => adminUsers.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
