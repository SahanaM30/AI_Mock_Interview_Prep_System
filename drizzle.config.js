import { defineConfig } from "drizzle-kit";
import { config } from "dotenv";

// Load .env.local file manually
config({ path: ".env.local" });

export default defineConfig({
  schema: "./utils/schema.js",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.NEXT_PUBLIC_DRIZZLE_DB_URL,
  },
  verbose: true,
  strict: true,
});
