import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema/school.ts",
  out: "./drizzle/school",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
