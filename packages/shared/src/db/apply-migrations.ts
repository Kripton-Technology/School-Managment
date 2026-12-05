import net from "node:net";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

// Prevent Node undici Happy Eyeballs from timing out on broken IPv6 routes
if (typeof net.setDefaultAutoSelectFamily === "function") {
  net.setDefaultAutoSelectFamily(false);
}

async function applyDir(connectionString: string, dirPath: string) {
  const sql = neon(connectionString);
  const files = (await readdir(dirPath))
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const content = await readFile(path.join(dirPath, file), "utf8");
    const statements = content
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);

    for (const stmt of statements) {
      try {
        const strings = Object.assign([stmt], { raw: [stmt] });
        await sql(strings);
      } catch (err) {
        const code = (err as { code?: string }).code;
        // 42P07 = duplicate_table, 42710 = duplicate_object (enum), 42701 = duplicate_column
        if (code === "42P07" || code === "42710" || code === "42701") {
          continue;
        }
        throw err;
      }
    }
    console.info(`Applied ${file}`);
  }
}

async function main() {
  const adminUrl = process.env.ADMIN_DATABASE_URL;
  const schoolUrl = process.env.DATABASE_URL;

  if (adminUrl) {
    console.info("Applying admin migrations...");
    await applyDir(adminUrl, path.join(process.cwd(), "drizzle", "admin"));
  }
  if (schoolUrl) {
    console.info("Applying school migrations...");
    await applyDir(schoolUrl, path.join(process.cwd(), "drizzle", "school"));
  }
  console.info("Migrations completed.");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
