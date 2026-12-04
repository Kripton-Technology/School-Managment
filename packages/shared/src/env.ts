import { z } from "zod";

export const schoolSiteEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required").optional(),
  AUTH_SECRET: z.string().min(32).optional(),
  ADMIN_APP_URL: z.string().url().optional(),
  INTERNAL_API_SECRET: z.string().min(16).optional(),
  SCHOOL_ID: z.string().min(1).optional(),
  NEXT_PUBLIC_SCHOOL_NAME: z.string().optional(),
  NEXT_PUBLIC_PRIMARY_COLOR: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  STORAGE_PROVIDER: z.enum(["local", "r2"]).default("local"),
  EMAIL_PROVIDER: z.enum(["console", "resend"]).default("console"),
  SMS_PROVIDER: z.enum(["console", "arkesel", "mnotify"]).default("console"),
});

export const adminAppEnvSchema = z.object({
  ADMIN_DATABASE_URL: z.string().min(1).optional(),
  AUTH_SECRET: z.string().min(32).optional(),
  ENCRYPTION_KEY: z.string().min(32).optional(),
  INTERNAL_API_SECRET: z.string().min(16).optional(),
  PAYSTACK_SECRET_KEY: z.string().optional(),
  PAYSTACK_PUBLIC_KEY: z.string().optional(),
  STORAGE_PROVIDER: z.enum(["local", "r2"]).default("local"),
  EMAIL_PROVIDER: z.enum(["console", "resend"]).default("console"),
  SMS_PROVIDER: z.enum(["console", "arkesel", "mnotify"]).default("console"),
});

export type SchoolSiteEnv = z.infer<typeof schoolSiteEnvSchema>;
export type AdminAppEnv = z.infer<typeof adminAppEnvSchema>;
