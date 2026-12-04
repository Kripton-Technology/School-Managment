import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { GradingRule } from "../db/schema/school";

export const GHANA_BASIC_GRADING: GradingRule[] = [
  { minScore: 80, maxScore: 100, grade: "1", remark: "Highest" },
  { minScore: 70, maxScore: 79, grade: "2", remark: "Higher" },
  { minScore: 60, maxScore: 69, grade: "3", remark: "High" },
  { minScore: 55, maxScore: 59, grade: "4", remark: "High Average" },
  { minScore: 50, maxScore: 54, grade: "5", remark: "Average" },
  { minScore: 45, maxScore: 49, grade: "6", remark: "Low Average" },
  { minScore: 40, maxScore: 44, grade: "7", remark: "Low" },
  { minScore: 35, maxScore: 39, grade: "8", remark: "Lower" },
  { minScore: 0, maxScore: 34, grade: "9", remark: "Lowest" },
];

export const GHANA_SHS_GRADING: GradingRule[] = [
  { minScore: 80, maxScore: 100, grade: "A1", remark: "Excellent" },
  { minScore: 70, maxScore: 79, grade: "B2", remark: "Very Good" },
  { minScore: 65, maxScore: 69, grade: "B3", remark: "Good" },
  { minScore: 60, maxScore: 64, grade: "C4", remark: "Credit" },
  { minScore: 55, maxScore: 59, grade: "C5", remark: "Credit" },
  { minScore: 50, maxScore: 54, grade: "C6", remark: "Credit" },
  { minScore: 45, maxScore: 49, grade: "D7", remark: "Pass" },
  { minScore: 40, maxScore: 44, grade: "E8", remark: "Pass" },
  { minScore: 0, maxScore: 39, grade: "F9", remark: "Fail" },
];

export const schoolDetailsSchema = z.object({
  name: z.string().min(2, "School name is required"),
  shortName: z.string().min(2, "Short name is required").max(16),
  slogan: z.string().max(160).optional().default(""),
  schoolType: z.enum(["Basic", "JHS", "SHS", "Combined"]).default("Basic"),
  address: z.string().optional().default(""),
  town: z.string().optional().default(""),
  region: z.string().optional().default(""),
  contactPhone: z.string().optional().default(""),
  contactEmail: z.string().email("Enter a valid email").or(z.literal("")).optional().default(""),
  website: z.string().optional().default(""),
  connectionString: z.string().optional().default(""),
});

export const schoolBrandingSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Choose a valid hex color"),
  logoUrl: z.string().nullable().optional(),
  bannerUrl: z.string().nullable().optional(),
  galleryImages: z
    .array(
      z.object({
        key: z.string(),
        url: z.string(),
        caption: z.string().optional(),
        alt: z.string().min(1, "Alt text is required"),
      })
    )
    .max(12, "Maximum of 12 gallery photos allowed")
    .default([]),
});

export const schoolLandingContentSchema = z.object({
  welcomeMessage: z.string().max(2000).optional().default(""),
  aboutText: z.string().max(4000).optional().default(""),
  visionText: z.string().max(1000).optional().default(""),
  showAdmissions: z.boolean().default(false),
  showGallery: z.boolean().default(true),
});

export const schoolAcademicsSchema = z.object({
  academicYearName: z.string().min(4, "Academic year is required"),
  gradingTemplate: z.enum(["ghana_basic", "ghana_shs"]).default("ghana_basic"),
  classesList: z.string().min(1, "Enter at least one class name"),
  subjectsList: z.string().min(1, "Enter at least one subject"),
});

export const schoolMoneySchema = z
  .object({
    collectionMode: z.enum(["platform", "school"]),
    resultFeeGhs: z.number().min(0, "Fee cannot be negative"),
    platformSharePct: z.number().int().min(0).max(100),
    schoolSharePct: z.number().int().min(0).max(100),
    settlementBank: z.string().optional().default(""),
    settlementAccount: z.string().optional().default(""),
  })
  .refine((d) => d.platformSharePct + d.schoolSharePct === 100, {
    message: "Platform and school share must add up to 100%",
    path: ["schoolSharePct"],
  });

export const schoolAdminPersonSchema = z.object({
  name: z.string().min(2, "Admin name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(9, "Phone number is required"),
  temporaryPassword: z.string().min(8, "Temporary password must be at least 8 characters"),
});

export const schoolDomainSchema = z.object({
  domain: z.string().optional().default(""),
  deploymentUrl: z.string().optional().default(""),
});

export interface LaunchChecklistItem {
  key: string;
  label: string;
  complete: boolean;
  required: boolean;
}

export function evaluateLaunchChecklist(input: {
  hasName: boolean;
  hasDatabaseConnection: boolean;
  hasPrimaryColor: boolean;
  hasLogo: boolean;
  hasMoneyConfig: boolean;
  hasSchoolAdmin: boolean;
  hasDeploymentUrl: boolean;
}): { items: LaunchChecklistItem[]; readyToLaunch: boolean } {
  const items: LaunchChecklistItem[] = [
    {
      key: "details",
      label: "School details and short name saved",
      complete: input.hasName,
      required: true,
    },
    {
      key: "database",
      label: "School Neon database connected",
      complete: input.hasDatabaseConnection,
      required: true,
    },
    {
      key: "branding",
      label: "Primary color selected",
      complete: input.hasPrimaryColor,
      required: true,
    },
    {
      key: "logo",
      label: "School logo uploaded",
      complete: input.hasLogo,
      required: false,
    },
    {
      key: "money",
      label: "Result fee, split, and collection mode configured",
      complete: input.hasMoneyConfig,
      required: true,
    },
    {
      key: "admin",
      label: "First School Admin account created",
      complete: input.hasSchoolAdmin,
      required: true,
    },
    {
      key: "domain",
      label: "Site URL or domain recorded",
      complete: input.hasDeploymentUrl,
      required: false,
    },
  ];

  const readyToLaunch = items
    .filter((i) => i.required)
    .every((i) => i.complete);

  return { items, readyToLaunch };
}

export function signInternalPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function verifyInternalSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  const expected = signInternalPayload(payload, secret);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
