import { createClient } from "@libsql/client";

/** Creates a fresh local SQLite database for the leaderboard, seeded with known scores. */
export default async function globalSetup() {
	const client = createClient({ url: "file:e2e.db" });

	await client.batch(
		[
			`CREATE TABLE IF NOT EXISTS scores (
				id integer PRIMARY KEY NOT NULL,
				name text NOT NULL,
				score integer NOT NULL,
				timestamp2 integer DEFAULT (unixepoch() * 1000) NOT NULL
			)`,
			"DELETE FROM scores",
			"INSERT INTO scores (name, score) VALUES ('Kira', 44), ('Femi', 38), ('Ada', 36)",
		],
		"write",
	);

	client.close();
}
