import { z } from "zod";
import { BACKGROUND_COLORS, DIFFICULTIES, type Difficulty, GAME_OPTIONS } from "@/constants/gameOptions";

export const scoreSchema = z.object({
	id: z.number(),
	name: z.string().trim().min(3, { message: "Name must be at least 3 characters." }),
	score: z.coerce.number(),
	createdAt: z.date(),
});

/**
 * The highest score a game can produce: one point per match, plus a point for
 * every second left on the clock. A deck with n symbols per card has n^2 - n + 1
 * cards, and the game ends when two are left.
 */
export function getMaxScore(difficulty: Difficulty) {
	const { SYMBOLS_PER_CARD, DURATION_SECONDS } = GAME_OPTIONS.DIFFICULTY[difficulty];
	const matches = SYMBOLS_PER_CARD ** 2 - SYMBOLS_PER_CARD + 1 - 2;
	return matches + DURATION_SECONDS;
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

/**
 * Query params for `/play`. Values are case-insensitive, and anything missing
 * or invalid falls back to the default instead of crashing the page.
 */
export const playSearchParamsSchema = z.object({
	difficulty: z.string().toUpperCase().pipe(z.enum(DIFFICULTIES)).catch("BEGINNER"),
	background: z.string().toLowerCase().pipe(z.enum(BACKGROUND_COLORS)).catch("orange"),
});

export type PlaySearchParams = z.infer<typeof playSearchParamsSchema>;

export function parsePlaySearchParams(searchParams: Record<string, string | string[] | undefined>): PlaySearchParams {
	const firstValue = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

	return playSearchParamsSchema.parse({
		difficulty: firstValue(searchParams.difficulty),
		background: firstValue(searchParams.background),
	});
}
