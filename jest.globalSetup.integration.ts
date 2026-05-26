import { execSync } from "child_process";
import * as dotenv from "dotenv";

export default async function globalSetup() {
  dotenv.config({ path: ".env" });

  const testUrl = process.env.DATABASE_URL_TEST;
  if (!testUrl) throw new Error("DATABASE_URL_TEST is not set in .env");

  // Neon's pooler URL does not support advisory locks required by prisma migrate.
  // Use DATABASE_DIRECT_URL_TEST (direct connection) for migrations if provided.
  const migrateUrl = process.env.DATABASE_DIRECT_URL_TEST ?? testUrl;

  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: migrateUrl },
    stdio: "inherit",
  });
}
