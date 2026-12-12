import { describe, expect, it } from "vitest";
import { getMaxScore, parsePlaySearchParams, scoreFormDataSchema } from "@/lib/zod/schemas";

describe("parsePlaySearchParams", () => {
	it("defaults to beginner on orange", () => {
		expect(parsePlaySearchParams({})).toEqual({ difficulty: "BEGINNER", background: "orange" });
	});

	it("accepts valid values in any case", () => {
		expect(parsePlaySearchParams({ difficulty: "Intermediate", background: "BLUE" })).toEqual({
			difficulty: "INTERMEDIATE",
			background: "blue",
		});
	});

	it("falls back to defaults for invalid values", () => {
		expect(parsePlaySearchParams({ difficulty: "expert", background: "<script>" })).toEqual({
			difficulty: "BEGINNER",
			background: "orange",
		});
	});

	it("uses the first value of a repeated param", () => {
		expect(parsePlaySearchParams({ difficulty: ["intermediate", "beginner"], background: ["pink"] })).toEqual({
			difficulty: "INTERMEDIATE",
			background: "pink",
		});
	});
});

describe("scoreFormDataSchema", () => {
	const parse = (entries: Record<string, string>) => scoreFormDataSchema.safeParse(entries);

	it("trims the name and coerces the score", () => {
		expect(parse({ name: "  Ada ", score: "36", difficulty: "BEGINNER" }).data).toEqual({
			name: "Ada",
			score: 36,
			difficulty: "BEGINNER",
		});
	});

	it("rejects names shorter than 3 or longer than 8 characters", () => {
		expect(parse({ name: "Al", score: "1", difficulty: "BEGINNER" }).error?.issues[0]?.message).toBe(
			"Name must be at least 3 characters.",
		);
		expect(parse({ name: "Alexandria", score: "1", difficulty: "BEGINNER" }).success).toBe(false);
	});

	it("caps the score at what the difficulty allows", () => {
		// Beginner: 11 matches + 45 seconds
		expect(getMaxScore("BEGINNER")).toBe(56);
		// Intermediate: 29 matches + 120 seconds
		expect(getMaxScore("INTERMEDIATE")).toBe(149);

		expect(parse({ name: "Ada", score: "56", difficulty: "BEGINNER" }).success).toBe(true);
		expect(parse({ name: "Ada", score: "57", difficulty: "BEGINNER" }).error?.issues[0]?.message).toBe(
			"That score isn't possible.",
		);
		expect(parse({ name: "Ada", score: "149", difficulty: "INTERMEDIATE" }).success).toBe(true);
	});

	it("rejects negative, fractional and missing scores or difficulties", () => {
		expect(parse({ name: "Ada", score: "-1", difficulty: "BEGINNER" }).success).toBe(false);
		expect(parse({ name: "Ada", score: "1.5", difficulty: "BEGINNER" }).success).toBe(false);
		expect(parse({ name: "Ada", score: "abc", difficulty: "BEGINNER" }).success).toBe(false);
		expect(parse({ name: "Ada", score: "10", difficulty: "EXPERT" }).success).toBe(false);
	});
});
