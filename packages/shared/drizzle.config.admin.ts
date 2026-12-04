import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema/admin.ts",
  out: "./drizzle/admin",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.ADMIN_DATABASE_URL ?? "",
  },
});
