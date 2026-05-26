import * as dotenv from "dotenv";

dotenv.config({ path: ".env" });

if (!process.env.DATABASE_URL_TEST) {
  throw new Error("DATABASE_URL_TEST is not set in .env");
}

process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;
