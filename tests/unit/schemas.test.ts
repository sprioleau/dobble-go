import { describe, expect, it } from "vitest";
import { parsePlaySearchParams, scoreFormDataSchema } from "@/lib/zod/schemas";
import getParsedFormData from "@/utils/getParsedFormData";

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

describe("getParsedFormData with scoreFormDataSchema", () => {
	function formData(entries: Record<string, string>) {
		const data = new FormData();
		for (const [key, value] of Object.entries(entries)) data.append(key, value);
		return data;
	}

	it("trims the name and coerces the score", () => {
		expect(
			getParsedFormData({ formData: formData({ name: "  Ada ", score: "36" }), schema: scoreFormDataSchema }),
		).toEqual({ name: "Ada", score: 36 });
	});

	it("rejects names shorter than 3 characters", () => {
		expect(() =>
			getParsedFormData({ formData: formData({ name: "Al", score: "1" }), schema: scoreFormDataSchema }),
		).toThrow("Name must be at least 3 characters.");
	});
});
