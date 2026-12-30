import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import credits from "@/story/credits.json";
import { createRound, LEVELS } from "@/story/rules";
import { parseSave } from "@/story/save";

const TOTAL = LEVELS.length;

describe("story save", () => {
	it("starts fresh from nothing, broken text or the wrong shape", () => {
		for (const text of [
			null,
			"",
			"{",
			"null",
			"[]",
			"7",
			'{"stars":"x","squad":4,"losses":[],"met":{},"map":"moon"}',
		]) {
			const save = parseSave(text, TOTAL);
			expect(save).toMatchObject({ stars: [], speed: "easy", squad: ["clear"], met: [], stop: 0, map: "roadtrip" });
		}
	});

	it("carries progress over from the first story mode", () => {
		const old = { stars: [3, 2, null, 1], speed: "hard", squad: ["spin", "clear"], losses: { 4: 2 } };
		expect(parseSave(JSON.stringify(old), TOTAL)).toEqual({
			stars: [3, 2, 0, 1],
			speed: "hard",
			squad: ["clear", "spin"],
			losses: { 4: 2 },
			met: [],
			open: false,
			stop: 2,
			map: "roadtrip",
		});
	});

	it("reads back what it wrote", () => {
		const save = { ...parseSave(null, TOTAL), stars: [3, 1], met: [0], stop: 2, map: "skyway" as const, open: true };
		expect(parseSave(JSON.stringify(save), TOTAL)).toEqual(save);
	});
});

describe("story boss battle", () => {
	const start = () => {
		const round = createRound(LEVELS[2] as (typeof LEVELS)[number], [], { random: () => 0.5 });
		let events = round.tick(0);
		for (let i = 0; i < 200 && !events.some(({ type }) => type === "warn"); i++) events = round.tick(0.05);
		expect(events).toContainEqual({ type: "warn", kinds: ["spin"] });
		return round;
	};

	it("a match during the wind-up blocks the attack", () => {
		const round = start();
		expect(round.match()).toContainEqual({ type: "blocked", kinds: ["spin"] });
		expect(round.state.attack).toEqual([]);
	});

	it("without a match the attack lands, and matches count double", () => {
		const round = start();
		for (let i = 0; i < 30 && !round.state.attack.length; i++) round.tick(0.05);
		expect(round.state.attack).toEqual([{ kind: "spin", level: 1 }]);
		expect(round.getValue()).toBe(2);
	});
});

describe("story music", () => {
	it.each(Object.entries(credits))("%s has both files, and borrowed music has full credits", (tune, credit) => {
		for (const type of ["ogg", "mp3"]) expect(existsSync(`public/music/${tune}.${type}`)).toBe(true);
		if (credit.licence === "Original") return;
		expect(credit.source).toMatch(/^https:/);
		expect(credit.licence).toMatch(/^(CC BY [34]\.0|CC0)$/);
		const readme = readFileSync("README.md", "utf8");
		expect(readme).toContain(credit.title);
		expect(readme).toContain(credit.source);
	});
});
