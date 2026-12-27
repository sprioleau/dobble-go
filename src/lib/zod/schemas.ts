import { z } from "zod";
import { DIFFICULTIES, type Difficulty, TIMED } from "@/game/settings";

export const scoreSchema = z.object({
	id: z.number(),
	name: z.string().trim().min(3, { message: "Name must be at least 3 characters." }),
	score: z.coerce.number(),
	createdAt: z.date(),
});

/** The highest score a Timed game can produce: a point per match, and one for every second left. */
export function getMaxScore(difficulty: Difficulty) {
	const { matches, seconds } = TIMED[difficulty];
	return matches + seconds;
}

/** A score submitted from the game over screen. The server re-checks it against the difficulty. */
export const scoreFormDataSchema = z
	.object({
		name: z
			.string()
			.trim()
			.min(3, { message: "Name must be at least 3 characters." })
			.max(8, { message: "Name must be 8 characters or fewer." }),
		score: z.coerce.number().int().min(0),
		difficulty: z.enum(DIFFICULTIES),
	})
	.refine(({ score, difficulty }) => score <= getMaxScore(difficulty), {
		message: "That score isn't possible.",
		path: ["score"],
	});

export const deleteScoreSchema = z.object({
	id: z.coerce.number(),
});
