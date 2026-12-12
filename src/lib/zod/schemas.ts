import { z } from "zod";
import { BACKGROUND_COLORS, DIFFICULTIES } from "@/constants/gameOptions";

export const scoreSchema = z.object({
	id: z.number(),
	name: z.string().trim().min(3, { message: "Name must be at least 3 characters." }),
	score: z.coerce.number(),
	createdAt: z.date(),
});

export const scoreFormDataSchema = scoreSchema.pick({
	name: true,
	score: true,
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
