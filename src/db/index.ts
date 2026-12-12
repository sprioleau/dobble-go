import "../../envConfig";

import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { z } from "zod";
import * as schema from "./schema";

const env = z
	.object({
		DATABASE_URL: z.string().min(1),
		DATABASE_AUTH_TOKEN: z.string().optional(),
	})
	.parse(process.env);

export const dbCredentials = {
	url: env.DATABASE_URL,
	authToken: env.DATABASE_AUTH_TOKEN || undefined,
};

const client = createClient(dbCredentials);
export const db = drizzle(client, { schema });
