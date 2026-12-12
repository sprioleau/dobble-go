import { defineConfig } from "drizzle-kit";
import { dbCredentials } from "@/db";

export default defineConfig({
	schema: "./src/db/schema.ts",
	out: "./src/db/migrations",
	dialect: "turso",
	dbCredentials,
});
