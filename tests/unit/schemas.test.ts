import { describe, expect, it } from "vitest";
import { getMaxScore, scoreFormDataSchema } from "@/lib/zod/schemas";

describe("scoreFormDataSchema", () => {
	const parse = (entries: Record<string, string>) => scoreFormDataSchema.safeParse(entries);

	it("trims the name and coerces the score", () => {
		expect(parse({ name: "  Ada ", score: "36", difficulty: "easy" }).data).toEqual({
			name: "Ada",
			score: 36,
			difficulty: "easy",
		});
	});

	it("rejects names shorter than 3 or longer than 8 characters", () => {
		expect(parse({ name: "Al", score: "1", difficulty: "easy" }).error?.issues[0]?.message).toBe(
			"Name must be at least 3 characters.",
		);
		expect(parse({ name: "Alexandria", score: "1", difficulty: "easy" }).success).toBe(false);
	});

	it("caps the score at what the difficulty allows", () => {
		// Easy: 11 matches + 45 seconds
		expect(getMaxScore("easy")).toBe(56);
		// Medium: 20 matches + 100 seconds
		expect(getMaxScore("medium")).toBe(120);

		expect(parse({ name: "Ada", score: "56", difficulty: "easy" }).success).toBe(true);
		expect(parse({ name: "Ada", score: "57", difficulty: "easy" }).error?.issues[0]?.message).toBe(
			"That score isn't possible.",
		);
		expect(parse({ name: "Ada", score: "120", difficulty: "medium" }).success).toBe(true);
	});

	it("rejects negative, fractional and missing scores or difficulties", () => {
		expect(parse({ name: "Ada", score: "-1", difficulty: "easy" }).success).toBe(false);
		expect(parse({ name: "Ada", score: "1.5", difficulty: "easy" }).success).toBe(false);
		expect(parse({ name: "Ada", score: "abc", difficulty: "easy" }).success).toBe(false);
		expect(parse({ name: "Ada", score: "10", difficulty: "expert" }).success).toBe(false);
	});
});
