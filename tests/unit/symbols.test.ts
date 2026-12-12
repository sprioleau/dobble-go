import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getAllSymbolSrcs, getDeckSymbolSrcs, getSymbolSrc, TOTAL_SYMBOLS } from "@/utils/symbols";

describe("symbols", () => {
	it("maps 0-based symbol indexes to 1-based files", () => {
		expect(getSymbolSrc(0)).toBe("/images/symbols/1.svg");
		expect(getSymbolSrc(99)).toBe("/images/symbols/100.svg");
	});

	it("has a file on disk for every symbol", () => {
		const srcs = getAllSymbolSrcs();
		expect(srcs).toHaveLength(TOTAL_SYMBOLS);
		for (const src of srcs) expect(existsSync(join("public", src))).toBe(true);
	});

	it("lists each symbol in a deck once", () => {
		expect(getDeckSymbolSrcs({ 0: [0, 1], 1: [1, 2] })).toEqual([
			"/images/symbols/1.svg",
			"/images/symbols/2.svg",
			"/images/symbols/3.svg",
		]);
	});
});
