import net from "node:net";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as adminSchema from "./schema/admin";
import * as schoolSchema from "./schema/school";

if (typeof net.setDefaultAutoSelectFamily === "function") {
  net.setDefaultAutoSelectFamily(false);
}

export function createAdminDb(connectionString?: string) {
  const url = connectionString ?? process.env.ADMIN_DATABASE_URL;
  if (!url) {
    throw new Error("ADMIN_DATABASE_URL is not configured.");
  }
  const sql = neon(url);
  return drizzle(sql, { schema: adminSchema });
}

export function createSchoolDb(connectionString?: string) {
  const url = connectionString ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured.");
  }
  const sql = neon(url);
  return drizzle(sql, { schema: schoolSchema });
}

export type AdminDb = ReturnType<typeof createAdminDb>;
export type SchoolDb = ReturnType<typeof createSchoolDb>;
