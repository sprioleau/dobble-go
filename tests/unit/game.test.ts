import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TOTAL_SYMBOLS } from "@/game/deal";
import { SYMBOL_ART } from "@/game/symbolArt";
import { SYMBOL_FILL } from "@/game/symbolFill";
import { getStage } from "@/game/unlimited";

describe("symbols", () => {
	it("bundles artwork for every symbol", () => {
		expect(SYMBOL_ART).toHaveLength(TOTAL_SYMBOLS);
		expect(SYMBOL_FILL).toHaveLength(TOTAL_SYMBOLS);
		for (const [index, svg] of SYMBOL_ART.entries()) {
			expect(svg.startsWith("<svg")).toBe(true);
			expect(existsSync(`public/images/symbols/${index + 1}.svg`)).toBe(true);
		}
	});
});

describe("unlimited stages", () => {
	it("goes from two disks to three to four, then adds attacks", () => {
		expect([1, 4, 6].map((stage) => getStage(stage).decoys)).toEqual([0, 1, 2]);
		expect(getStage(8).attacks).toHaveLength(0);
		expect(getStage(9).attacks).toHaveLength(1);
		expect(new Set(getStage(13).attacks).size).toBe(2);
	});

	it("always leaves enough symbols to deal from", () => {
		for (let stage = 1; stage < 40; stage++) {
			const { symbolsPerDisk, decoys } = getStage(stage, 3);
			expect(symbolsPerDisk * (2 + decoys)).toBeLessThan(TOTAL_SYMBOLS / 2);
		}
	});
});
